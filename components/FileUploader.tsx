import React, { useCallback, useState } from 'react';
import { Upload, FileAudio, FileVideo, X } from 'lucide-react';
import { FileData, MediaType } from '../types';

interface FileUploaderProps {
  onFileSelected: (data: FileData) => void;
  onClear: () => void;
  currentFile: FileData | null;
  disabled: boolean;
}

// Limits:
// 500MB for Video (because we strip audio, so we can handle large inputs)
// 19MB for Audio (direct upload limit)
const MAX_VIDEO_SIZE_MB = 500; 
const MAX_AUDIO_SIZE_MB = 19; 

export const FileUploader: React.FC<FileUploaderProps> = ({ onFileSelected, onClear, currentFile, disabled }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const processFile = useCallback(async (file: File) => {
    setError(null);
    
    const isAudio = file.type.startsWith('audio/');
    const isVideo = file.type.startsWith('video/');

    if (!isAudio && !isVideo) {
      setError("Unsupported file type. Please upload an audio or video file.");
      return;
    }

    // Check limits based on type
    if (isVideo && file.size > MAX_VIDEO_SIZE_MB * 1024 * 1024) {
       setError(`Video is too large. Limit is ${MAX_VIDEO_SIZE_MB}MB for this demo.`);
       return;
    }

    if (isAudio && file.size > MAX_AUDIO_SIZE_MB * 1024 * 1024) {
       setError(`Audio file is too large. Limit is ${MAX_AUDIO_SIZE_MB}MB.`);
       return;
    }

    try {
      // For video, we don't read the full base64 yet to save memory. 
      // We just need the file object. Logic for extraction happens in App.tsx
      
      let base64Data = "";
      
      // Only read base64 immediately if it's small audio
      if (isAudio) {
         const base64 = await fileToBase64(file);
         base64Data = base64.split(',')[1];
      }

      const fileData: FileData = {
        file,
        previewUrl: URL.createObjectURL(file),
        type: isAudio ? MediaType.AUDIO : MediaType.VIDEO,
        base64: base64Data, // Empty for video initially
        mimeType: file.type
      };
      onFileSelected(fileData);
    } catch (err) {
      setError("Failed to read file.");
    }
  }, [onFileSelected]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (disabled) return;
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  }, [disabled, processFile]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    if (!disabled) setIsDragging(true);
  }, [disabled]);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  }, [processFile]);

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = (error) => reject(error);
    });
  };

  if (currentFile) {
    return (
      <div className="w-full bg-zinc-900 border border-zinc-700 rounded-xl p-4 relative animate-fade-in">
        <button 
          onClick={onClear}
          disabled={disabled}
          className="absolute top-2 right-2 p-1 bg-zinc-800 rounded-full hover:bg-zinc-700 text-zinc-400 hover:text-zinc-200 transition-colors disabled:opacity-50 z-10"
        >
          <X size={16} />
        </button>
        
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-lg bg-indigo-500/20 flex items-center justify-center text-indigo-400 shrink-0">
            {currentFile.type === MediaType.AUDIO ? <FileAudio size={24} /> : <FileVideo size={24} />}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-zinc-200 truncate">{currentFile.file.name}</p>
            <p className="text-xs text-zinc-500">
              {(currentFile.file.size / (1024 * 1024)).toFixed(2)} MB • {currentFile.type}
            </p>
          </div>
        </div>

        <div className="mt-4 bg-zinc-950 rounded-lg overflow-hidden border border-zinc-800">
          {currentFile.type === MediaType.VIDEO ? (
            <video 
              src={currentFile.previewUrl} 
              controls 
              className="w-full max-h-[300px] object-contain"
            />
          ) : (
            <audio 
              src={currentFile.previewUrl} 
              controls 
              className="w-full p-2"
            />
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="w-full">
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        className={`
          relative w-full h-64 border-2 border-dashed rounded-xl transition-all duration-200 ease-in-out flex flex-col items-center justify-center gap-4
          ${isDragging 
            ? 'border-indigo-500 bg-indigo-500/10' 
            : 'border-zinc-700 bg-zinc-900/50 hover:bg-zinc-900 hover:border-zinc-600'
          }
          ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
        `}
      >
        <input
          type="file"
          accept="audio/*,video/*"
          onChange={handleInputChange}
          disabled={disabled}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
        />
        
        <div className="w-16 h-16 rounded-full bg-zinc-800 flex items-center justify-center text-zinc-400">
          <Upload size={32} />
        </div>
        
        <div className="text-center">
          <p className="text-lg font-medium text-zinc-200">Drop audio or video here</p>
          <p className="text-sm text-zinc-500 mt-1">or click to browse</p>
        </div>
        
        <div className="flex flex-col gap-1 items-center text-xs text-zinc-600 mt-2">
           <span className="bg-zinc-800 px-2 py-1 rounded">Video limit: ~500MB (Extracted locally)</span>
           <span>Audio limit: ~19MB</span>
        </div>
      </div>
      
      {error && (
        <div className="mt-2 text-sm text-red-400 bg-red-400/10 p-2 rounded-lg border border-red-400/20">
          {error}
        </div>
      )}
    </div>
  );
};
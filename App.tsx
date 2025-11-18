import React, { useState, useRef, useEffect } from 'react';
import { FileUploader } from './components/FileUploader';
import { ResultDisplay } from './components/ResultDisplay';
import { transcribeFile, analyzeTranscript } from './services/geminiService';
import { extractAudioFromVideo } from './services/audioUtils';
import { FileData, Status, MediaType } from './types';
import { Sparkles, Loader2, Bot, PenTool, FileText, BrainCircuit, ArrowLeft, Send, Cog } from 'lucide-react';

const QUICK_PROMPTS = [
  { id: 'summarize', label: 'Summarize', prompt: 'Provide a comprehensive summary of the content, highlighting key topics and takeaways.' },
  { id: 'actions', label: 'Action Items', prompt: 'Extract all action items, to-do lists, and agreed-upon next steps.' },
  { id: 'details', label: 'Key Details', prompt: 'List all important dates, times, locations, and proper names mentioned.' },
  { id: 'sentiment', label: 'Sentiment', prompt: 'Analyze the tone and sentiment of the speakers.' },
  { id: 'questions', label: 'Potential Questions', prompt: 'What are 3 questions the speakers did not answer?' },
];

const App: React.FC = () => {
  const [currentFile, setCurrentFile] = useState<FileData | null>(null);
  const [status, setStatus] = useState<Status>(Status.IDLE);
  const [error, setError] = useState<string | null>(null);
  
  // Stage 1: The core data
  const [transcript, setTranscript] = useState<string | null>(null);
  
  // Stage 2: The interaction
  const [chatInput, setChatInput] = useState<string>("");
  const [analysisResult, setAnalysisResult] = useState<string | null>(null);

  // Refs for scrolling
  const resultsEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (analysisResult) {
      resultsEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [analysisResult]);

  const handleFileSelected = (fileData: FileData) => {
    setCurrentFile(fileData);
    setTranscript(null);
    setAnalysisResult(null);
    setError(null);
    setStatus(Status.IDLE);
  };

  const handleClearFile = () => {
    setCurrentFile(null);
    setTranscript(null);
    setAnalysisResult(null);
    setError(null);
    setStatus(Status.IDLE);
  };

  const handleTranscribe = async () => {
    if (!currentFile) return;

    setError(null);

    try {
      let dataToTranscribe = currentFile.base64;
      let mimeToTranscribe = currentFile.mimeType;

      // Step 1: If it is a video, extract and downsample audio
      if (currentFile.type === MediaType.VIDEO) {
        setStatus(Status.EXTRACTING_AUDIO);
        // Extract audio to 16kHz mono WAV base64
        dataToTranscribe = await extractAudioFromVideo(currentFile.file);
        mimeToTranscribe = 'audio/wav';
      }

      // Step 2: Transcribe
      setStatus(Status.transcribing);
      const text = await transcribeFile(dataToTranscribe, mimeToTranscribe);
      setTranscript(text);
      setStatus(Status.COMPLETED);
    } catch (e: any) {
      setError(e.message || "Failed to transcribe file");
      setStatus(Status.ERROR);
    }
  };

  const handleAnalyze = async (promptText: string) => {
    if (!transcript) return;

    setStatus(Status.ANALYZING);
    setAnalysisResult(null); // Clear previous analysis to show loading state for new one
    
    try {
      const result = await analyzeTranscript(transcript, promptText);
      setAnalysisResult(result);
      setStatus(Status.COMPLETED);
      // Clear input if it was a custom typed message
      if (promptText === chatInput) {
        setChatInput("");
      }
    } catch (e: any) {
      setError(e.message || "Failed to analyze transcript");
      setStatus(Status.COMPLETED); // Return to completed state so they can try again
    }
  };

  const isTranscribing = status === Status.transcribing;
  const isExtracting = status === Status.EXTRACTING_AUDIO;
  const isProcessing = isTranscribing || isExtracting;
  const isAnalyzing = status === Status.ANALYZING;

  return (
    <div className="h-screen bg-zinc-950 text-zinc-200 selection:bg-indigo-500/30 flex flex-col overflow-hidden">
      {/* Header */}
      <header className="border-b border-zinc-800 bg-zinc-950 shrink-0">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-gradient-to-br from-indigo-500 to-purple-600 p-1.5 rounded-lg">
              <Sparkles size={18} className="text-white" />
            </div>
            <h1 className="text-lg font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-zinc-400">
              Gemini Media Analyst
            </h1>
          </div>
          {transcript && (
             <button 
                onClick={handleClearFile}
                className="text-xs text-zinc-500 hover:text-zinc-300 flex items-center gap-1 transition-colors"
             >
                <ArrowLeft size={14} /> Start Over
             </button>
          )}
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 overflow-hidden relative">
        
        {!transcript ? (
          /* State 1: Upload & Transcribe */
          <div className="h-full overflow-y-auto">
            <div className="max-w-2xl mx-auto px-4 py-12 space-y-8">
              <div className="text-center space-y-4">
                <h2 className="text-3xl font-bold text-white">Upload Media</h2>
                <p className="text-zinc-400">
                  First, let's transcribe your audio or video file. Once transcribed, you can ask questions and extract insights instantly.
                </p>
              </div>

              <div className="bg-zinc-900/50 border border-zinc-800 p-6 rounded-2xl space-y-6">
                <FileUploader 
                  onFileSelected={handleFileSelected} 
                  onClear={handleClearFile} 
                  currentFile={currentFile}
                  disabled={isProcessing}
                />

                <button
                  onClick={handleTranscribe}
                  disabled={!currentFile || isProcessing}
                  className={`
                    w-full py-4 px-6 rounded-xl font-semibold text-white shadow-lg transition-all transform
                    ${!currentFile || isProcessing 
                      ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed shadow-none' 
                      : 'bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 active:scale-[0.99]'
                    }
                    flex items-center justify-center gap-2
                  `}
                >
                  {isExtracting ? (
                     <>
                        <Cog size={20} className="animate-spin" />
                        Optimizing Audio...
                     </>
                  ) : isTranscribing ? (
                    <>
                      <Loader2 size={20} className="animate-spin" />
                      Transcribing...
                    </>
                  ) : (
                    <>
                      <FileText size={20} />
                      Start Transcription
                    </>
                  )}
                </button>

                {error && (
                  <div className="p-4 bg-red-950/30 border border-red-900/50 rounded-xl text-red-400 text-sm flex items-start gap-3 animate-fade-in">
                    <div className="mt-0.5 shrink-0">⚠️</div>
                    <div>{error}</div>
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          /* State 2: Dashboard (Split View) */
          <div className="h-full flex flex-col lg:flex-row">
            
            {/* Left Panel: Transcription (Persistent) */}
            <div className="lg:w-1/2 h-1/2 lg:h-full border-b lg:border-b-0 lg:border-r border-zinc-800 bg-zinc-900/20 flex flex-col min-h-0">
               <div className="p-4 border-b border-zinc-800 bg-zinc-950/50 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-indigo-400">
                    <FileText size={18} />
                    <h3 className="font-semibold text-zinc-200">Source Transcript</h3>
                  </div>
                  <span className="text-xs text-zinc-500 uppercase tracking-wider font-medium">Read Only</span>
               </div>
               <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
                  <ResultDisplay 
                    title="Full Transcription" 
                    content={transcript} 
                    icon={<FileText size={16} />}
                    maxHeight="h-full" // Let it fill container
                    className="h-full shadow-none border-zinc-800/50"
                  />
               </div>
            </div>

            {/* Right Panel: Analysis & Chat */}
            <div className="lg:w-1/2 h-1/2 lg:h-full flex flex-col bg-zinc-950 min-h-0">
               {/* Analysis Output Area */}
               <div className="flex-1 overflow-y-auto p-4 custom-scrollbar space-y-4">
                  {!analysisResult && !isAnalyzing ? (
                     <div className="h-full flex flex-col items-center justify-center text-zinc-500 space-y-4 opacity-60">
                        <Bot size={48} className="text-zinc-700" />
                        <p className="text-center max-w-xs">Select a quick prompt below or type your own question to analyze the transcript.</p>
                     </div>
                  ) : (
                    <>
                      {analysisResult && (
                        <ResultDisplay 
                          title="AI Analysis" 
                          content={analysisResult} 
                          icon={<BrainCircuit size={18} className="text-purple-400" />}
                          maxHeight="max-h-none"
                          className="animate-fade-in border-purple-500/30"
                        />
                      )}
                      {isAnalyzing && (
                         <div className="flex items-center justify-center p-8 text-purple-400 animate-pulse gap-3">
                            <Loader2 size={24} className="animate-spin" />
                            <span className="font-medium">Analyzing transcript context...</span>
                         </div>
                      )}
                      <div ref={resultsEndRef} />
                    </>
                  )}
               </div>

               {/* Input Area */}
               <div className="p-4 border-t border-zinc-800 bg-zinc-900/30 space-y-4">
                  
                  {/* Quick Prompts */}
                  <div className="flex flex-wrap gap-2">
                    {QUICK_PROMPTS.map((item) => (
                      <button
                        key={item.id}
                        onClick={() => handleAnalyze(item.prompt)}
                        disabled={isAnalyzing}
                        className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white rounded-lg transition-all border border-zinc-700 hover:border-zinc-600 disabled:opacity-50"
                      >
                        <PenTool size={12} />
                        {item.label}
                      </button>
                    ))}
                  </div>

                  {/* Text Input */}
                  <div className="relative flex items-center gap-2">
                     <div className="relative flex-1">
                        <input 
                          type="text"
                          value={chatInput}
                          onChange={(e) => setChatInput(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && !isAnalyzing && handleAnalyze(chatInput)}
                          placeholder="Ask a specific question about the transcript..."
                          disabled={isAnalyzing}
                          className="w-full bg-zinc-900 border border-zinc-700 rounded-xl pl-4 pr-12 py-3 text-sm text-zinc-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all placeholder-zinc-600 disabled:opacity-50"
                        />
                        <button
                           onClick={() => handleAnalyze(chatInput)}
                           disabled={!chatInput.trim() || isAnalyzing}
                           className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-500 disabled:bg-zinc-700 disabled:text-zinc-500 transition-colors"
                        >
                           <Send size={16} />
                        </button>
                     </div>
                  </div>
               </div>
            </div>

          </div>
        )}
      </main>
    </div>
  );
};

export default App;
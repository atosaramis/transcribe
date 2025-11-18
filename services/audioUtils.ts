/**
 * Services for client-side audio processing.
 * This allows us to strip audio from large video files and downsample it 
 * to 16kHz Mono (ideal for Speech-to-Text) to save bandwidth and stay within API limits.
 */

// Helper to convert AudioBuffer to WAV Blob
const bufferToWav = (abuffer: AudioBuffer, len: number): Blob => {
  const numOfChan = abuffer.numberOfChannels;
  const length = len * numOfChan * 2 + 44;
  const buffer = new ArrayBuffer(length);
  const view = new DataView(buffer);
  const channels = [];
  let i;
  let sample;
  let offset = 0;
  let pos = 0;

  // write WAVE header
  setUint32(0x46464952); // "RIFF"
  setUint32(length - 8); // file length - 8
  setUint32(0x45564157); // "WAVE"

  setUint32(0x20746d66); // "fmt " chunk
  setUint32(16); // length = 16
  setUint16(1); // PCM (uncompressed)
  setUint16(numOfChan);
  setUint32(abuffer.sampleRate);
  setUint32(abuffer.sampleRate * 2 * numOfChan); // avg. bytes/sec
  setUint16(numOfChan * 2); // block-align
  setUint16(16); // 16-bit (hardcoded in this implementation)

  setUint32(0x61746164); // "data" - chunk
  setUint32(length - pos - 4); // chunk length

  // write interleaved data
  for (i = 0; i < abuffer.numberOfChannels; i++)
    channels.push(abuffer.getChannelData(i));

  while (pos < len) {
    for (i = 0; i < numOfChan; i++) {
      // interleave channels
      sample = Math.max(-1, Math.min(1, channels[i][pos])); // clamp
      sample = (0.5 + sample < 0 ? sample * 32768 : sample * 32767) | 0; // scale to 16-bit signed int
      view.setInt16(44 + offset, sample, true); // write 16-bit sample
      offset += 2;
    }
    pos++;
  }

  return new Blob([buffer], { type: 'audio/wav' });

  function setUint16(data: number) {
    view.setUint16(pos, data, true);
    pos += 2;
  }

  function setUint32(data: number) {
    view.setUint32(pos, data, true);
    pos += 4;
  }
};

export const extractAudioFromVideo = async (videoFile: File): Promise<string> => {
  // 1. Read the file into an ArrayBuffer
  const arrayBuffer = await videoFile.arrayBuffer();

  // 2. Decode the audio data from the video file
  const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
  
  try {
    const decodedAudio = await audioContext.decodeAudioData(arrayBuffer);

    // 3. Create an OfflineAudioContext to resample/mixdown
    // We want 16kHz Mono (standard for Speech Recognition) to save massive space
    const targetSampleRate = 16000;
    const targetChannels = 1;
    
    const offlineCtx = new OfflineAudioContext(
      targetChannels, 
      decodedAudio.duration * targetSampleRate, 
      targetSampleRate
    );

    // 4. Create a buffer source and connect it to the offline destination
    const source = offlineCtx.createBufferSource();
    source.buffer = decodedAudio;
    source.connect(offlineCtx.destination);
    source.start();

    // 5. Render the audio
    const renderedBuffer = await offlineCtx.startRendering();

    // 6. Convert to WAV Blob
    const wavBlob = bufferToWav(renderedBuffer, renderedBuffer.length);

    // 7. Convert Blob to Base64 string
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(wavBlob);
      reader.onloadend = () => {
        const base64 = (reader.result as string).split(',')[1];
        resolve(base64);
      };
      reader.onerror = reject;
    });
  } catch (error) {
    console.error("Audio extraction failed", error);
    throw new Error("Failed to extract audio from video. The file format might not be supported by the browser.");
  } finally {
    await audioContext.close();
  }
};
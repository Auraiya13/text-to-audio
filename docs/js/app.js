const $ = (s) => document.querySelector(s);

const textInput = $('#textInput');
const languageSelect = $('#languageSelect');
const voiceList = $('#voiceList');
const playBtn = $('#playBtn');
const pauseBtn = $('#pauseBtn');
const stopBtn = $('#stopBtn');
const downloadBtn = $('#downloadBtn');
const status = $('#status');

const speedRange = $('#speedRange');
const pitchRange = $('#pitchRange');
const volumeRange = $('#volumeRange');
const speedValue = $('#speedValue');
const pitchValue = $('#pitchValue');
const volumeValue = $('#volumeValue');

let allVoices = [];
let selectedVoice = null;
let speaking = false;

// Language -> Google TTS code (for MP3 download)
const GOOGLE_CODE = {
  'hi-IN':'hi',
  'en-IN':'en',
  'en-US':'en',
  'en-GB':'en'
};

function setStatus(msg, cls=''){
  status.className = 'status ' + cls;
  status.textContent = msg;
}

// Detect gender heuristically from voice name
function guessGender(v){
  const name = (v.name||'').toLowerCase();
  const femaleWords = ['female','woman','karen','moira','tessa','zira','samantha','victoria','google UK English Female',' hiccup'];
  if(femaleWords.some(w=>name.includes(w.toLowerCase()))) return 'Female';
  return 'Male';
}

function loadVoices(){
  allVoices = window.speechSynthesis ? window.speechSynthesis.getVoices() : [];
  renderVoices();
}

function renderVoices(){
  const lang = languageSelect.value;
  let voices = allVoices.filter(v => v.lang.replace('_','-').toLowerCase().startsWith(lang.slice(0,2).toLowerCase()));

  // Prefer exact language match, then same language prefix, then limit to 4-6 options
  const exact = voices.filter(v => v.lang.replace('_','-').toLowerCase() === lang.toLowerCase());
  if(exact.length) voices = exact;
  voices = voices.slice(0, 6);

  if(!voices.length){
    voiceList.innerHTML = '<div class="loading">No voices found for this language. Try another.</div>';
    selectedVoice = null;
    return;
  }

  voiceList.innerHTML = voices.map((v, i) => `
    <div class="voice-btn ${selectedVoice && selectedVoice.name===v.name ? 'active':''}" data-name="${v.name.replace(/"/g,'&quot;')}">
      <span class="voice-icon">${guessGender(v)==='Female'?'👩':'👨'}</span>
      <span class="voice-name">Voice ${i+1}</span>
      <span class="voice-meta">${guessGender(v)} • ${v.lang}</span>
    </div>
  `).join('');

  if(!selectedVoice || !voices.some(v=>v.name===selectedVoice.name)){
    selectedVoice = null; // let user choose
  }

  $$voiceEvents();
}

function $$voiceEvents(){
  voiceList.querySelectorAll('.voice-btn').forEach(btn=>{
    btn.onclick = ()=>{
      voiceList.querySelectorAll('.voice-btn').forEach(b=>b.classList.remove('active'));
      btn.classList.add('active');
      selectedVoice = allVoices.find(v=>v.name===btn.dataset.name) || null;
      setStatus(`Selected: ${guessGender(selectedVoice)} voice (${selectedVoice.lang})`);
    };
  });
}

function stopSpeech(){
  window.speechSynthesis.cancel();
  speaking = false;
  playBtn.disabled = false;
  pauseBtn.disabled = true;
  stopBtn.disabled = true;
}

function play(){
  const text = textInput.value.trim();
  if(!text){ setStatus('Please enter some text first.', 'error'); return; }

  if(speaking){ window.speechSynthesis.cancel(); }

  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = languageSelect.value;
  if(selectedVoice) utter.voice = selectedVoice;
  utter.rate = parseFloat(speedRange.value);
  utter.pitch = parseFloat(pitchRange.value);
  utter.volume = parseFloat(volumeRange.value);

  utter.onstart = ()=>{
    speaking = true;
    playBtn.disabled = true;
    pauseBtn.disabled = false;
    stopBtn.disabled = false;
    setStatus('🔊 Playing...', 'playing');
  };
  utter.onend = ()=>{
    speaking = false;
    playBtn.disabled = false;
    pauseBtn.disabled = true;
    stopBtn.disabled = true;
    setStatus('✅ Playback finished');
  };
  utter.onerror = (e)=>{
    speaking = false;
    playBtn.disabled = false;
    pauseBtn.disabled = true;
    setStatus('Error: ' + (e.error||'playback failed'), 'error');
  };

  window.speechSynthesis.speak(utter);
}

function pause(){
  if(speaking && window.speechSynthesis.paused){
    window.speechSynthesis.resume();
    pauseBtn.textContent = '⏸️ Pause';
    setStatus('🔊 Playing...', 'playing');
  } else if(speaking){
    window.speechSynthesis.pause();
    pauseBtn.textContent = '▶️ Resume';
    setStatus('⏸️ Paused');
  }
}

// Download via Google Translate TTS endpoint (returns MP3)
async function download(){
  const text = textInput.value.trim();
  if(!text){ setStatus('Please enter some text first.', 'error'); return; }

  if(text.length > 200){
    setStatus('⚠️ Download supports up to 200 characters (Google TTS limit). Use Play for longer text.', 'error');
    return;
  }

  const lang = GOOGLE_CODE[languageSelect.value] || 'en';
  const url = `https://translate.google.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(text)}&tl=${lang}&client=tw-ob`;

  setStatus('Preparing download...');
  try{
    const res = await fetch(url);
    if(!res.ok) throw new Error('HTTP '+res.status);
    const blob = await res.blob();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `speech_${lang}_${Date.now()}.mp3`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(a.href);
    setStatus('✅ MP3 downloaded!');
  }catch(e){
    setStatus('Download unavailable on this network. Use Play instead.', 'error');
  }
}

// Events
playBtn.onclick = play;
pauseBtn.onclick = pause;
stopBtn.onclick = stopSpeech;
downloadBtn.onclick = download;

languageSelect.onchange = ()=>{ stopSpeech(); selectedVoice = null; renderVoices(); };

speedRange.oninput = ()=> speedValue.textContent = parseFloat(speedRange.value).toFixed(1)+'x';
pitchRange.oninput = ()=> pitchValue.textContent = parseFloat(pitchRange.value).toFixed(1);
volumeRange.oninput = ()=> volumeValue.textContent = Math.round(parseFloat(volumeRange.value)*100)+'%';

// Init
if(window.speechSynthesis){
  window.speechSynthesis.onvoiceschanged = loadVoices;
  loadVoices();
  setStatus('Ready — select a voice and press Play');
}else{
  voiceList.innerHTML = '<div class="loading">Speech synthesis not supported in this browser.</div>';
  setStatus('Your browser does not support Text-to-Speech', 'error');
}

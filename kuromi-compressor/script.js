const fileInput = document.getElementById('fileInput');
const dropZone = document.getElementById('drop-zone');
const browseBtn = document.getElementById('browseBtn');
const fileList = document.getElementById('fileList');
const compressBtn = document.getElementById('compressBtn');
const statusEl = document.getElementById('status');
const levelEl = document.getElementById('level');

let files = [];

browseBtn.addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', e => handleFiles(Array.from(e.target.files)));

['dragenter','dragover'].forEach(ev => {
  dropZone.addEventListener(ev, (e)=>{e.preventDefault();dropZone.classList.add('dragover')});
});
['dragleave','drop'].forEach(ev => {
  dropZone.addEventListener(ev, (e)=>{e.preventDefault();dropZone.classList.remove('dragover')});
});

dropZone.addEventListener('drop', e => {
  const dropped = Array.from(e.dataTransfer.files || []);
  handleFiles(dropped);
});

function handleFiles(list){
  for(const f of list){
    if(!f || !f.name) continue;
    files.push(f);
  }
  renderFileList();
}

function renderFileList(){
  fileList.innerHTML = '';
  if(files.length===0){
    fileList.innerHTML = '<li class="file-item">Tidak ada file dipilih</li>';
    return;
  }
  files.forEach((f, idx) => {
    const li = document.createElement('li'); li.className='file-item';
    const meta = document.createElement('div'); meta.className='file-meta';
    const thumb = document.createElement('div'); thumb.className='file-thumb'; thumb.textContent = f.name.split('.').pop().toUpperCase();
    const info = document.createElement('div');
    info.innerHTML = `<div style="font-weight:600">${escapeHtml(f.name)}</div><div style="font-size:0.9rem;color:#666">${formatBytes(f.size)}</div>`;
    meta.appendChild(thumb); meta.appendChild(info);

    const actions = document.createElement('div');
    const removeBtn = document.createElement('button'); removeBtn.textContent='Hapus'; removeBtn.className='link-btn';
    removeBtn.addEventListener('click', ()=>{ files.splice(idx,1); renderFileList() });
    actions.appendChild(removeBtn);

    li.appendChild(meta); li.appendChild(actions);
    fileList.appendChild(li);
  });
}

compressBtn.addEventListener('click', async ()=>{
  if(files.length===0){ statusEl.textContent='Pilih minimal 1 file dulu ✨'; return; }
  statusEl.textContent = 'Mulai kompres...';

  for(const f of files){
    statusEl.textContent = `Mengompres ${f.name} ...`;
    try{
      await compressFileAndDownload(f, parseInt(levelEl.value));
    }catch(err){
      console.error(err);
      statusEl.textContent = `Gagal kompres ${f.name}: ${err.message}`;
    }
  }

  statusEl.textContent = 'Selesai! Cek hasil download di browser-mu.';
});

function compressFileAndDownload(file, level){
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file'));
    reader.onload = () => {
      try{
        const arr = new Uint8Array(reader.result);
        const compressed = pako.deflate(arr, { level: Math.max(1, Math.min(9, level)) });
        const blob = new Blob([compressed], { type: 'application/gzip' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = file.name + '.gz';
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        resolve();
      }catch(e){
        reject(e);
      }
    };
    reader.readAsArrayBuffer(file);
  });
}

function formatBytes(bytes){
  if(bytes===0) return '0 B';
  const k = 1024, sizes=['B','KB','MB','GB','TB'];
  const i = Math.floor(Math.log(bytes)/Math.log(k));
  return parseFloat((bytes/Math.pow(k,i)).toFixed(2)) + ' ' + sizes[i];
}
function escapeHtml(s){ return s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;'); }

renderFileList();

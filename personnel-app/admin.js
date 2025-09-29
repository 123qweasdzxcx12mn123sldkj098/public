// a<script type="module">
  // Import the functions you need from the SDKs you need
  import { initializeApp } from "https://www.gstatic.com/firebasejs/12.3.0/firebase-app.js";
  import { getAnalytics } from "https://www.gstatic.com/firebasejs/12.3.0/firebase-analytics.js";
  // TODO: Add SDKs for Firebase products that you want to use
  // https://firebase.google.com/docs/web/setup#available-libraries

  // Your web app's Firebase configuration
  // For Firebase JS SDK v7.20.0 and later, measurementId is optional
  const firebaseConfig = {
    apiKey: "AIzaSyBaWwounLnfQMgBiPApoNWrggYbh_lLlv8",
    authDomain: "ajente-02.firebaseapp.com",
    projectId: "ajente-02",
    storageBucket: "ajente-02.firebasestorage.app",
    messagingSenderId: "58066750163",
    appId: "1:58066750163:web:d4c31fcc1df291db92e226",
    measurementId: "G-YPYPVE0MRV"
  };

  // Initialize Firebase
  const app = initializeApp(firebaseConfig);
  const analytics = getAnalytics(app);
</script>

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
/* ====================================================== */

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);

// UI refs
const adminAuth = document.getElementById('admin-auth');
const recordsDiv = document.getElementById('records');
const searchInput = document.getElementById('searchInput');
const filterColt = document.getElementById('filterColt');
const exportCSVBtn = document.getElementById('exportCSV');
const exportXLSXBtn = document.getElementById('exportXLSX');
const refreshBtn = document.getElementById('refreshBtn');
const pagination = document.getElementById('pagination');

let allRecords = [];
let unsubscribe = null;
const PAGE_SIZE = 10;
let currentPage = 1;

// auth UI & check admin custom claim
function renderAdminUI(user, tokenResult){
  if(!user){
    adminAuth.innerHTML = `<button id="signinBtn" class="btn">Sign in</button>`;
    document.getElementById('signinBtn').onclick = showLoginModal;
    return;
  }
  const isAdmin = tokenResult?.claims?.admin === true;
  if(!isAdmin){
    adminAuth.innerHTML = `<span>Signed in: ${user.email} (no admin access)</span> <button id="signoutBtn" class="btn">Sign out</button>`;
    document.getElementById('signoutBtn').onclick = ()=> signOut(auth);
    recordsDiv.innerHTML = '<p style="color:crimson">Access denied. You must be an admin.</p>';
    return;
  }
  adminAuth.innerHTML = `<span>Admin: ${user.email}</span> <button id="signoutBtn" class="btn">Sign out</button>`;
  document.getElementById('signoutBtn').onclick = ()=> signOut(auth);
  startRealtime();
}

// small login modal
function showLoginModal(){
  const modal = document.createElement('div');
  modal.className='card'; modal.style.position='fixed'; modal.style.left='50%'; modal.style.top='50%';
  modal.style.transform='translate(-50%,-50%)'; modal.style.zIndex=9999;
  modal.innerHTML = `
    <h3>Admin Sign in</h3>
    <input id="adm-email" placeholder="Email">
    <input id="adm-pass" placeholder="Password" type="password">
    <div style="display:flex;gap:8px;margin-top:8px">
      <button id="adm-signin" class="btn">Sign in</button>
      <button id="adm-close" class="btn" style="background:#666">Close</button>
    </div>
  `;
  document.body.appendChild(modal);
  document.getElementById('adm-close').onclick = ()=> modal.remove();
  document.getElementById('adm-signin').onclick = async ()=>{
    try{
      await signInWithEmailAndPassword(auth, document.getElementById('adm-email').value, document.getElementById('adm-pass').value);
      modal.remove();
    }catch(e){ alert('Sign in failed: '+e.message) }
  };
}

// auth state
onAuthStateChanged(auth, async user=>{
  if(!user) return renderAdminUI(null,null);
  const token = await user.getIdTokenResult(true);
  renderAdminUI(user, token);
});

// realtime listener
function startRealtime(){
  if(unsubscribe) unsubscribe();
  const q = query(collection(db,'personnel'), orderBy('createdAt','desc'));
  unsubscribe = onSnapshot(q, snap=>{
    allRecords = [];
    snap.forEach(docSnap=>{
      allRecords.push({ id: docSnap.id, ...docSnap.data() });
    });
    renderPage();
  }, err=>{
    recordsDiv.innerHTML = `<p style="color:red">Realtime error: ${err.message}</p>`;
  });
}

// rendering with pagination
function renderPage(){
  const filtered = allRecords.filter(r=>{
    const s = searchInput.value.trim().toLowerCase();
    const colt = filterColt.value;
    const matchName = !s || (r.name || '').toLowerCase().includes(s);
    const matchColt = !colt || r.colt === colt;
    return matchName && matchColt;
  });
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  if(currentPage > totalPages) currentPage = totalPages;
  const start = (currentPage-1)*PAGE_SIZE;
  const pageItems = filtered.slice(start, start+PAGE_SIZE);

  if(!pageItems.length) recordsDiv.innerHTML = '<p>No records.</p>';
  else {
    recordsDiv.innerHTML = pageItems.map(r=> cardHTML(r)).join('');
  }

  // pagination UI
  pagination.innerHTML = `Page ${currentPage} / ${totalPages} &nbsp; <button ${currentPage<=1?'disabled':''} onclick="prevPage()">Prev</button> <button ${currentPage>=totalPages?'disabled':''} onclick="nextPage()">Next</button>`;
}

// card HTML
function cardHTML(r){
  return `
    <div class="record-card" id="card-${r.id}">
      ${r.photo? `<img src="${r.photo}" alt="photo" style="float:right;max-width:100px;border-radius:8px">`:''}
      <p><strong>${r.name}</strong></p>
      <p>Gender: ${r.gender} • Age: ${r.age} • Colt: ${r.colt}</p>
      <p>${r.address}</p>
      <p>Ethnicity: ${r.ethnicity} • Religion: ${r.religion}</p>
      <div style="margin-top:8px;display:flex;gap:6px">
        <button class="btn" onclick="startEdit('${r.id}')">Edit</button>
        <button class="btn" onclick="deleteRec('${r.id}','${r.photo || ''}')">Delete</button>
      </div>
      <div id="edit-area-${r.id}" style="margin-top:10px"></div>
      <div style="clear:both"></div>
    </div>
  `;
}

// global helpers for pagination and operations on window
window.prevPage = () => { currentPage = Math.max(1, currentPage-1); renderPage(); };
window.nextPage = () => { currentPage++; renderPage(); };

// search/filter
searchInput.addEventListener('input', ()=> { currentPage=1; renderPage(); });
filterColt.addEventListener('change', ()=> { currentPage=1; renderPage(); });
refreshBtn.addEventListener('click', ()=> startRealtime());

// edit flow
window.startEdit = (id)=>{
  const r = allRecords.find(x=>x.id===id);
  const area = document.getElementById(`edit-area-${id}`);
  area.innerHTML = `
    <input id="e-name-${id}" value="${r.name}">
    <input id="e-gender-${id}" value="${r.gender}">
    <input id="e-age-${id}" value="${r.age}" type="number">
    <input id="e-address-${id}" value="${r.address}">
    <input id="e-ethnicity-${id}" value="${r.ethnicity}">
    <input id="e-religion-${id}" value="${r.religion}">
    <input id="e-colt-${id}" value="${r.colt}">
    <div style="margin-top:6px"><button class="btn" onclick="saveEdit('${id}')">Save</button> <button class="btn" onclick="cancelEdit('${id}')">Cancel</button></div>
  `;
};
window.cancelEdit = id => document.getElementById(`edit-area-${id}`).innerHTML = '';

// save edit
window.saveEdit = async(id)=>{
  const data = {
    name: document.getElementById(`e-name-${id}`).value,
    gender: document.getElementById(`e-gender-${id}`).value,
    age: parseInt(document.getElementById(`e-age-${id}`).value,10),
    address: document.getElementById(`e-address-${id}`).value,
    ethnicity: document.getElementById(`e-ethnicity-${id}`).value,
    religion: document.getElementById(`e-religion-${id}`).value,
    colt: document.getElementById(`e-colt-${id}`).value,
  };
  try{
    await updateDoc(doc(db,'personnel',id), data);
  }catch(e){ alert('Update failed: '+e.message) }
};

// delete
window.deleteRec = async(id, photoURL)=>{
  if(!confirm('Delete record?')) return;
  try{
    await deleteDoc(doc(db,'personnel',id));
    if(photoURL){
      try{
        const pRef = ref(storage, photoURL);
        await deleteObject(pRef);
      }catch(e){ console.warn('Photo deletion error', e) }
    }
  }catch(e){ alert('Delete failed: '+e.message) }
};

// CSV export
exportCSVBtn.addEventListener('click', ()=>{
  const rows = allRecords.map(r => ({
    Name: r.name, Gender: r.gender, Age: r.age, Address: r.address,
    Ethnicity: r.ethnicity, Religion: r.religion, Colt: r.colt, PhotoURL: r.photo || ''
  }));
  const headers = Object.keys(rows[0] || {});
  const csv = [headers.join(',')].concat(rows.map(row => headers.map(h=>`"${(row[h]||'').toString().replace(/"/g,'""')}"`).join(','))).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'personnel_export.csv'; a.click(); URL.revokeObjectURL(url);
});

// XLSX export using SheetJS
exportXLSXBtn.addEventListener('click', ()=>{
  const ws = XLSX.utils.json_to_sheet(allRecords.map(r=>({
    Name: r.name, Gender: r.gender, Age: r.age, Address: r.address, Ethnicity: r.ethnicity, Religion: r.religion, Colt: r.colt, PhotoURL: r.photo || ''
  })));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Personnel');
  XLSX.writeFile(wb, 'personnel_export.xlsx');
});

// start
startRealtime();

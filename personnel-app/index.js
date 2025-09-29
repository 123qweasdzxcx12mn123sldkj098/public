<script type="module">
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

// helpers
const $ = id => document.getElementById(id);
const toast = (txt, timeout=3000) => {
  const t = $('toast');
  t.hidden = false; t.textContent = txt;
  setTimeout(()=> t.hidden = true, timeout);
};

// auth area UI
const authArea = $('auth-area');
function renderAuthUI(user){
  if(user){
    authArea.innerHTML = `
      <span>Signed in: ${user.email}</span>
      <button id="signoutBtn" class="btn small">Sign out</button>
    `;
    $('signoutBtn').onclick = ()=> signOut(auth).then(()=> toast('Signed out'));
  } else {
    authArea.innerHTML = `
      <button id="showLogin" class="btn small">Sign In</button>
    `;
    $('showLogin').onclick = showLoginModal;
  }
}

// very small modal login (email/password)
function showLoginModal(){
  const modal = document.createElement('div');
  modal.className = 'card';
  modal.style.position='fixed'; modal.style.left='50%'; modal.style.top='50%';
  modal.style.transform='translate(-50%,-50%)'; modal.style.zIndex=9999;
  modal.innerHTML = `
    <h3>Sign In / Create Account</h3>
    <input id="m-email" placeholder="Email">
    <input id="m-pass" placeholder="Password" type="password">
    <div style="display:flex;gap:8px;margin-top:8px">
      <button id="m-signin" class="btn">Sign in</button>
      <button id="m-create" class="btn">Create</button>
      <button id="m-close" class="btn" style="background:#666">Close</button>
    </div>
  `;
  document.body.appendChild(modal);
  $('m-close').onclick = ()=> modal.remove();
  $('m-signin').onclick = async ()=>{
    try{
      await signInWithEmailAndPassword(auth, $('m-email').value, $('m-pass').value);
      toast('Signed in');
      modal.remove();
    }catch(e){ toast('Sign in failed: '+e.message) }
  };
  $('m-create').onclick = async ()=>{
    try{
      await createUserWithEmailAndPassword(auth, $('m-email').value, $('m-pass').value);
      toast('Account created & signed in');
      modal.remove();
    }catch(e){ toast('Create account failed: '+e.message) }
  };
}

// load auth state
onAuthStateChanged(auth, user => {
  renderAuthUI(user);
});

// image compression helper using canvas
async function compressImage(file, maxSize=1000){
  if(!file) return null;
  const img = await createImageBitmap(file);
  const canvas = document.createElement('canvas');
  const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img,0,0,canvas.width,canvas.height);
  return new Promise((res)=> canvas.toBlob(blob => res(blob), 'image/jpeg', 0.75));
}

// preview image
$('photo').addEventListener('change', async (e)=>{
  const f = e.target.files[0];
  if(!f) { $('preview').innerHTML=''; return; }
  const reader = new FileReader();
  reader.onload = ()=> $('preview').innerHTML = `<img src="${reader.result}" alt="preview">`;
  reader.readAsDataURL(f);
});

// submit handler with auth-check, validation, compress & upload
$('personnelForm').addEventListener('submit', async (ev)=>{
  ev.preventDefault();
  const user = auth.currentUser;
  if(!user) { toast('You must sign in first'); return showLoginModal(); }

  // collect & validate
  const name = $('name').value.trim();
  const gender = $('gender').value;
  const age = parseInt($('age').value,10);
  const address = $('address').value.trim();
  const ethnicity = $('ethnicity').value.trim();
  const religion = $('religion').value.trim();
  const colt = $('colt').value;
  if(!name || !gender || isNaN(age) || !address || !ethnicity || !religion || !colt){
    toast('Please fill all fields correctly');
    return;
  }

  $('submitBtn').disabled = true;
  toast('Saving...');

  try{
    let photoURL = '';
    const inputFile = $('photo').files[0];
    if(inputFile){
      // compress
      const compressed = await compressImage(inputFile, 1200);
      const path = `photos/${Date.now()}_${inputFile.name.replace(/\s/g,'_')}`;
      const storageRef = ref(storage, path);
      await uploadBytes(storageRef, compressed || inputFile);
      photoURL = await getDownloadURL(storageRef);
    }

    await addDoc(collection(db, 'personnel'), {
      name, gender, age, address, ethnicity, religion, colt,
      photo: photoURL, createdAt: serverTimestamp(), createdBy: user.uid
    });

    toast('Personnel saved');
    $('personnelForm').reset();
    $('preview').innerHTML='';
  }catch(err){
    console.error(err);
    toast('Save failed: ' + err.message);
  }finally{
    $('submitBtn').disabled = false;
  }
});

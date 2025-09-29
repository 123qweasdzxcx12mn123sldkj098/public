//<script type="module">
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
// Init Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

async function loadDashboard() {
  const snapshot = await getDocs(collection(db, "personnel"));
  const data = snapshot.docs.map(doc => doc.data());

  // === COUNTS ===
  const total = data.length;
  const alpha = data.filter(r => r.colt === "Alpha Colt").length;
  const bravo = data.filter(r => r.colt === "Bravo Colt").length;
  const charlie = data.filter(r => r.colt === "Charlie Colt").length;

  document.getElementById("totalPersonnel").textContent = total;
  document.getElementById("alphaCount").textContent = alpha;
  document.getElementById("bravoCount").textContent = bravo;
  document.getElementById("charlieCount").textContent = charlie;

  // === GENDER CHART ===
  const genders = {};
  data.forEach(r => {
    genders[r.gender] = (genders[r.gender] || 0) + 1;
  });

  new Chart(document.getElementById("genderChart"), {
    type: "pie",
    data: {
      labels: Object.keys(genders),
      datasets: [{
        data: Object.values(genders),
        backgroundColor: ["#6b8e23", "#808080", "#b0c4de"]
      }]
    }
  });

  // === COLT CHART ===
  new Chart(document.getElementById("coltChart"), {
    type: "bar",
    data: {
      labels: ["Alpha Colt", "Bravo Colt", "Charlie Colt"],
      datasets: [{
        label: "Personnel Count",
        data: [alpha, bravo, charlie],
        backgroundColor: ["#6b8e23", "#808080", "#556b2f"]
      }]
    }
  });

  // === AGE DISTRIBUTION ===
  const ageGroups = { "18-25":0, "26-35":0, "36-45":0, "46-60":0, "60+":0 };
  data.forEach(r => {
    const age = parseInt(r.age);
    if (age >= 18 && age <= 25) ageGroups["18-25"]++;
    else if (age <= 35) ageGroups["26-35"]++;
    else if (age <= 45) ageGroups["36-45"]++;
    else if (age <= 60) ageGroups["46-60"]++;
    else if (age > 60) ageGroups["60+"]++;
  });

  new Chart(document.getElementById("ageChart"), {
    type: "line",
    data: {
      labels: Object.keys(ageGroups),
      datasets: [{
        label: "Age Distribution",
        data: Object.values(ageGroups),
        borderColor: "#6b8e23",
        backgroundColor: "rgba(107,142,35,0.2)",
        fill: true,
        tension: 0.4
      }]
    }
  });
}

loadDashboard();

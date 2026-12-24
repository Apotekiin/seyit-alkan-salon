import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, signInAnonymously, signInWithEmailAndPassword, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore, collection, doc, getDoc, onSnapshot, runTransaction, deleteDoc, getDocs, query, where } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

// Firebase yapılandırması
const firebaseConfig = {
  apiKey: "AIzaSyAR5rC9makx_dMdMzwpZZ2kfoxeRuIJWv4",
  authDomain: "seyit-alkan-salon.firebaseapp.com",
  projectId: "seyit-alkan-salon",
  storageBucket: "seyit-alkan-salon.firebasestorage.app",
  messagingSenderId: "957685906160",
  appId: "1:957685906160:web:37eb33d697f5854b192035",
  measurementId: "G-67ZYSX4H1TR"
};

const ADMIN_EMAIL = "tekinapo787@gmail.com";
const BARBERS = ["Serkan", "Serhad"];
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const $ = s => document.querySelector(s);
const dateKey = offset => {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
};
const fmt = key => new Date(key+"T12:00:00").toLocaleDateString("tr-TR", {weekday:"short",day:"2-digit",month:"short"});

let selectedDate = dateKey(0), selectedBarber = "Serkan", selectedSlot = null, unsubscribe = null, admin = false, slotsData = {};

$("#year").textContent = new Date().getFullYear();

function toast(msg) {
  const el = $("#toast");
  el.textContent = msg;
  el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 3000);
}

function renderDates() {
  $("#dates").innerHTML = Array.from({length:7},(_,i) => {
    const key = dateKey(i), d = new Date(key+"T12:00:00");
    return `<button class="date-card ${key===selectedDate?"active":""}" data-date="${key}"><small>${d.toLocaleDateString("tr-TR",{weekday:"short"}).toUpperCase()}</small><b>${String(d.getDate()).padStart(2,"0")}</b></button>`;
  }).join("");
  $("#dates").querySelectorAll("button").forEach(b => b.onclick = () => {
    selectedDate = b.dataset.date;
    renderDates();
    listenSlots();
  });
}

function idFor(hour) {
  return `${selectedDate}_${selectedBarber}_${hour}`;
}

function renderSlots() {
  const now = new Date(), today = dateKey(0);
  $("#slots").innerHTML = Array.from({length:14},(_,i) => i+9).map(hour => {
    const id = idFor(hour), booked = slotsData[id];
    const past = selectedDate===today && hour<=now.getHours();
    const disabled = !!booked || past;
    return `<button class="slot ${!disabled?"available":""}" ${disabled?"disabled":""} data-hour="${hour}">${String(hour).padStart(2,"0")}:00<span class="slot-note">${past?"SÜRESİ GEÇTİ":booked?"DOLU":"MÜSAİT"}</span></button>`;
  }).join("");
  $("#slots").querySelectorAll("button:not(:disabled)").forEach(b => b.onclick = () => openBooking(Number(b.dataset.hour)));
  $("#slotStatus").textContent = "09:00 — 23:00";
  $("#slotStatus").style.color = "#9caa8e";
}

function listenSlots() {
  if (unsubscribe) unsubscribe();
  $("#slots").innerHTML = '<p class="muted">Müsaitlik kontrol ediliyor…</p>';
  const q = query(collection(db,"saatler"),where("gun","==",selectedDate),where("berber","==",selectedBarber));
  unsubscribe = onSnapshot(q, snap => {
    slotsData = {};
    snap.forEach(d => slotsData[d.id] = d.data());
    renderSlots();
  }, err => {
    console.error(err);
    $("#slots").innerHTML = '<p class="muted">Saatler yüklenemedi. Firebase erişim kurallarını kontrol edin.</p>';
  });
}

$("#barbers").querySelectorAll("button").forEach(b => b.onclick = () => {
  selectedBarber = b.dataset.barber;
  $("#barbers").querySelectorAll("button").forEach(x => x.classList.toggle("active",x===b));
  listenSlots();
});

function openBooking(hour) {
  selectedSlot = {hour,id:idFor(hour)};
  $("#chosenSlot").textContent = `${selectedBarber} · ${fmt(selectedDate)} · ${String(hour).padStart(2,"0")}:00`;
  $("#bookingMessage").textContent = "";
  $("#bookingDialog").showModal();
}

$("#bookingForm").addEventListener("submit", async e => {
  if (e.submitter?.value === "cancel") return;
  e.preventDefault();
  const name = $("#customerName").value.trim(), phone = $("#customerPhone").value.trim();
  if (!name || phone.replace(/\D/g,"").length < 10) {
    $("#bookingMessage").textContent = "Lütfen ad soyad ve geçerli telefon girin.";
    return;
  }
  const user = auth.currentUser;
  if (!user) {
    $("#bookingMessage").textContent = "Bağlantı hazırlanıyor, tekrar deneyin.";
    return;
  }
  const {hour,id} = selectedSlot;
  const slotRef = doc(db,"saatler",id), appointmentRef = doc(db,"randevular",id);
  $("#confirmBooking").disabled = true;
  try {
    await runTransaction(db, async tx => {
      const existing = await tx.get(slotRef);
      if (existing.exists()) throw new Error("Bu saat artık dolu.");
      const common = {gun:selectedDate,berber:selectedBarber,saat:hour,uid:user.uid};
      tx.set(slotRef,common);
      tx.set(appointmentRef,{...common,ad:name,tel:phone});
    });
    $("#bookingDialog").close();
    toast("Randevunuz başarıyla alındı.");
  } catch(err) {
    $("#bookingMessage").textContent = err.message === "Bu saat artık dolu." ? err.message : "Randevu alınamadı. Firebase kurallarını kontrol edin.";
    console.error(err);
  } finally {
    $("#confirmBooking").disabled = false;
  }
});

$("#adminOpen").onclick = () => {
  $("#adminMessage").textContent = "";
  $("#adminDialog").showModal();
  $("#adminLogout").hidden = !admin;
  if (admin) loadAdminAppointments();
};

$("#adminForm").addEventListener("submit", async e => {
  if (e.submitter?.value === "cancel") return;
  e.preventDefault();
  try {
    await signInWithEmailAndPassword(auth,$("#adminEmail").value.trim(),$("#adminPassword").value);
    admin = true;
    $("#adminMessage").textContent = "Yönetici girişi başarılı.";
    $("#adminLogout").hidden = false;
    loadAdminAppointments();
  } catch(err) {
    $("#adminMessage").textContent = "Giriş başarısız. E-posta ve şifreyi kontrol edin.";
    console.error(err);
  }
});

$("#adminLogout").onclick = async () => {
  await signOut(auth);
  admin = false;
  await signInAnonymously(auth);
  $("#adminAppointments").innerHTML = "";
  $("#adminMessage").textContent = "Oturum kapatıldı.";
};

async function loadAdminAppointments() {
  if (!admin) return;
  const q = query(collection(db,"randevular"),where("gun","==",selectedDate));
  const snap = await getDocs(q);
  $("#adminAppointments").innerHTML = "<p class='eyebrow'>SEÇİLİ GÜNÜN RANDEVULARI</p>" + snap.docs.sort((a,b) => a.data().saat-b.data().saat).map(d => {
    const x = d.data();
    return `<div class="admin-row"><b>${String(x.saat).padStart(2,"0")}:00 · ${x.berber}</b><br>${escapeHtml(x.ad||"")} · ${escapeHtml(x.tel||"")} <button data-cancel="${d.id}">İPTAL</button></div>`;
  }).join("");
  $("#adminAppointments").querySelectorAll("[data-cancel]").forEach(b => b.onclick = async () => {
    if (!confirm("Bu randevu iptal edilsin mi?")) return;
    try {
      await deleteDoc(doc(db,"saatler",b.dataset.cancel));
      await deleteDoc(doc(db,"randevular",b.dataset.cancel));
      loadAdminAppointments();
    } catch(e) {
      toast("İptal başarısız.");
    }
  });
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g,c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}

onAuthStateChanged(auth, async user => {
  if (user) {
    admin = !!user.email && user.email === ADMIN_EMAIL;
    listenSlots();
  } else {
    try {
      await signInAnonymously(auth);
    } catch(e) {
      $("#slots").innerHTML = "<p class='muted'>Firebase anonim girişi etkin değil veya web yapılandırması eksik.</p>";
      console.error(e);
    }
  }
});

renderDates();

const observer = new IntersectionObserver(entries => entries.forEach(e => {
  if (e.isIntersecting) {
    e.target.animate([{opacity:0,transform:"translateY(24px)"},{opacity:1,transform:"translateY(0)"}],{duration:850,easing:"cubic-bezier(.2,.8,.2,1)",fill:"both"});
    observer.unobserve(e.target);
  }
}), {threshold:.12});

document.querySelectorAll(".reveal").forEach(el => observer.observe(el));

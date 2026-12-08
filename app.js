(() => {
  const WEDDING_DATE = new Date("2027-03-14T10:00:00+05:30");
  const FIREBASE_VERSION = "11.0.2";

  const formView = document.getElementById("form-view");
  const confirmationView = document.getElementById("confirmation-view");
  const form = document.getElementById("rsvp-form");
  const attendingDetails = document.getElementById("attending-details");
  const attendingRadios = document.querySelectorAll('input[name="attending"]');
  const submitBtn = document.getElementById("submit-btn");
  const btnText = submitBtn.querySelector(".btn-text");
  const btnSpinner = submitBtn.querySelector(".btn-spinner");
  const formError = document.getElementById("form-error");
  const demoBanner = document.getElementById("demo-banner");
  const confirmTitle = document.getElementById("confirm-title");
  const confirmMessage = document.getElementById("confirm-message");
  const addCalendarBtn = document.getElementById("add-calendar-btn");
  const resetFormBtn = document.getElementById("reset-form-btn");

  const config = window.FIREBASE_CONFIG || {};
  const isFirebaseConfigured =
    Boolean(config.apiKey) &&
    config.apiKey !== "YOUR_API_KEY" &&
    Boolean(config.projectId) &&
    config.projectId !== "YOUR_PROJECT_ID";

  if (!isFirebaseConfigured) {
    demoBanner.classList.remove("hidden");
  }

  let firestoreApi = null;

  async function getFirestoreApi() {
    if (firestoreApi) return firestoreApi;
    const [{ initializeApp }, { getFirestore, collection, addDoc, serverTimestamp }] =
      await Promise.all([
        import(`https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}/firebase-app.js`),
        import(`https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}/firebase-firestore.js`)
      ]);

    const app = initializeApp(config);
    const db = getFirestore(app);
    firestoreApi = { db, collection, addDoc, serverTimestamp };
    return firestoreApi;
  }

  // Countdown timer
  function updateCountdown() {
    const now = new Date();
    const diff = WEDDING_DATE - now;

    if (diff <= 0) {
      document.getElementById("cd-days").textContent = "0";
      document.getElementById("cd-hours").textContent = "0";
      document.getElementById("cd-mins").textContent = "0";
      return;
    }

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const mins = Math.floor((diff / (1000 * 60)) % 60);

    document.getElementById("cd-days").textContent = String(days);
    document.getElementById("cd-hours").textContent = String(hours);
    document.getElementById("cd-mins").textContent = String(mins);
  }

  updateCountdown();
  setInterval(updateCountdown, 30000);

  // Toggle guest count field based on attendance
  function syncAttendanceFields() {
    const selected = document.querySelector('input[name="attending"]:checked');
    const isAttending = !selected || selected.value === "yes";
    attendingDetails.classList.toggle("hidden", !isAttending);
  }

  attendingRadios.forEach((radio) => {
    radio.addEventListener("change", syncAttendanceFields);
  });
  syncAttendanceFields();

  function showError(msg) {
    formError.textContent = msg;
    formError.classList.remove("hidden");
  }

  function clearError() {
    formError.textContent = "";
    formError.classList.add("hidden");
  }

  function setLoading(isLoading) {
    submitBtn.disabled = isLoading;
    btnText.textContent = isLoading ? "Saving RSVP..." : "Send RSVP";
    btnSpinner.classList.toggle("hidden", !isLoading);
  }

  async function saveRsvp(payload) {
    if (isFirebaseConfigured) {
      const { db, collection, addDoc, serverTimestamp } = await getFirestoreApi();
      await addDoc(collection(db, "rsvps"), {
        ...payload,
        submittedAt: serverTimestamp()
      });
      return;
    }

    // Local preview fallback when Firebase keys haven't been added yet
    const existing = JSON.parse(localStorage.getItem("wedding_rsvp_preview") || "[]");
    existing.push({ ...payload, submittedAt: new Date().toISOString() });
    localStorage.setItem("wedding_rsvp_preview", JSON.stringify(existing));
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearError();

    const fullName = form.fullName.value.trim();
    const phone = form.phone.value.trim();
    const email = form.email.value.trim();
    const attending = form.attending.value;
    const guestCount = attending === "yes" ? Number(form.guestCount.value) : 0;
    const message = form.message.value.trim();

    if (!fullName) {
      showError("Please enter your full name.");
      form.fullName.focus();
      return;
    }

    if (!phone || phone.replace(/\D/g, "").length < 7) {
      showError("Please enter a valid phone or WhatsApp number.");
      form.phone.focus();
      return;
    }

    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showError("Please enter a valid email address or leave it blank.");
      form.email.focus();
      return;
    }

    const payload = {
      fullName,
      phone,
      email: email || null,
      attending: attending === "yes",
      guestCount,
      message: message || null
    };

    setLoading(true);
    try {
      await saveRsvp(payload);

      if (payload.attending) {
        confirmTitle.textContent = `Thank you, ${fullName.split(" ")[0]}!`;
        confirmMessage.textContent =
          `We've noted your RSVP for ${guestCount} ${guestCount === 1 ? "guest" : "guests"}. ` +
          "We can't wait to celebrate with you at Samruddhi Lawns on 14 March 2027.";
        addCalendarBtn.classList.remove("hidden");
      } else {
        confirmTitle.textContent = `Thank you, ${fullName.split(" ")[0]}`;
        confirmMessage.textContent =
          "We're sorry you won't be able to make it, and we truly appreciate your warm wishes.";
        addCalendarBtn.classList.add("hidden");
      }

      formView.classList.add("hidden");
      confirmationView.classList.remove("hidden");
    } catch (err) {
      console.error("RSVP submission error:", err);
      showError("Something went wrong while saving your RSVP. Please try again in a moment.");
    } finally {
      setLoading(false);
    }
  });

  // Download .ics calendar file
  addCalendarBtn.addEventListener("click", () => {
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Nimish & Pranita Wedding//RSVP//EN",
      "BEGIN:VEVENT",
      "DTSTART:20270314T043000Z",
      "DTEND:20270314T163000Z",
      "SUMMARY:Nimish & Pranita's Wedding",
      "LOCATION:Samruddhi Lawns, Solapur Road, Bhawani Peth, Barshi, Maharashtra",
      "DESCRIPTION:Celebrating the wedding of Nimish Shah and Pranita Barbade.",
      "END:VEVENT",
      "END:VCALENDAR"
    ].join("\r\n");

    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "Nimish-Pranita-Wedding.ics";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  });

  resetFormBtn.addEventListener("click", () => {
    form.reset();
    syncAttendanceFields();
    clearError();
    confirmationView.classList.add("hidden");
    formView.classList.remove("hidden");
  });
})();

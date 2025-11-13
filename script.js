import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.3/firebase-app.js";
import { getFirestore, collection, doc, setDoc, getDoc } from "https://www.gstatic.com/firebasejs/10.12.3/firebase-firestore.js";

document.addEventListener('DOMContentLoaded', () => {
  const firebaseConfig = {
    apiKey: "AIzaSyBWmR_7Hg360ZfT7lbQYrEaMAHF-k5wFdU",
    authDomain: "digital-business-card-c3c5a.firebaseapp.com",
    projectId: "digital-business-card-c3c5a",
  };

  const app = initializeApp(firebaseConfig);
  const db = getFirestore(app);

  const cardPreview = document.getElementById('card-preview');
  const nameInput = document.getElementById('name');
  const professionInput = document.getElementById('profession');
  const servicesInput = document.getElementById('services');
  const whatsappInput = document.getElementById('whatsapp');
  const locationInput = document.getElementById('location');
  const hoursInput = document.getElementById('hours');
  const templateSelect = document.getElementById('template');
  const colorInput = document.getElementById('color');
  const photoInput = document.getElementById('photo');
  const saveBtn = document.getElementById('save-btn');
  const generateBtn = document.getElementById('generate-btn');
  const downloadBtn = document.getElementById('download-btn');
  const shareLink = document.getElementById('share-link');
  const shareSection = document.getElementById('share-section');
  const copyLinkBtn = document.getElementById('copy-link');
  const qrCodeDiv = document.getElementById('qr-code');

  let cardData = {
    cardId: '',
    name: 'Your Name',
    profession: 'Your Profession',
    photo: '',
    services: [],
    whatsapp: '',
    location: '',
    hours: '',
    template: 'template1',
    color: '#4a6bff',
    timestamp: Date.now()
  };

  function showToast(msg) {
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = msg;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
  }

  // Updated function
  function updateCardPreview() {
    const name = cardData.name || 'Your Name';
    const profession = cardData.profession || 'Your Profession';
    const services = cardData.services.length ? cardData.services : [];
    const whatsapp = cardData.whatsapp || '';
    const location = cardData.location || '';
    const hours = cardData.hours || '';

    cardPreview.style.setProperty('--primary-color', cardData.color);
    cardPreview.className = `card ${cardData.template}`;

    cardPreview.innerHTML = `
      <div class="card-header">
        ${cardData.photo
          ? `<div class="card-photo"><img src="${cardData.photo}" alt="${name}" crossorigin="anonymous"></div>`
          : `<div class="card-photo" style="background:#ccc;"></div>`}
        <h2>${name}</h2>
        <p>${profession}</p>
      </div>
      <div class="card-body">
        ${services.length ? `
          <h3>Services</h3>
          <ul style="list-style-type: disc; padding-left: 20px;">
            ${services.map(s => `<li>${s}</li>`).join('')}
          </ul>` : ''}
        
        <div class="card-contact">
          <h3>Contact Info</h3>
          <ul class="contact-list" style="list-style:none; padding:0; margin:10px 0;">
            ${whatsapp ? `<li><strong>WhatsApp:</strong> ${whatsapp}</li>` : ''}
            ${location ? `<li><strong>Location:</strong> ${location}</li>` : ''}
            ${hours ? `<li><strong>Hours:</strong> ${hours}</li>` : ''}
          </ul>
        </div>
      </div>`;
  }

  function handlePhotoUpload(e) {
  const file = e.target.files?.[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = ev => {
    const imageData = ev.target.result;
    cardData.photo = imageData;
    updateCardPreview();

    // Also show image inside the form preview circle
    const previewDiv = document.getElementById('image-preview');
    previewDiv.innerHTML = `<img src="${imageData}" alt="Preview">`;
  };
  reader.readAsDataURL(file);
}


  async function saveCardData() {
    try {
      if (!cardData.cardId) cardData.cardId = 'card_' + Math.random().toString(36).substr(2, 9);
      cardData.timestamp = Date.now();
      await setDoc(doc(collection(db, 'cards'), cardData.cardId), cardData);
      showToast('Card saved successfully!');
      return cardData.cardId;
    } catch (e) {
      console.error('Error saving card:', e);
      showToast('Failed to save card: ' + e.message);
    }
  }

  async function generateShareLink() {
    const id = await saveCardData();
    if (!id) return;

    const url = `${window.location.origin}${window.location.pathname}?card=${id}`;
    shareLink.value = url;
    shareSection.style.display = 'block';
    downloadBtn.disabled = false;

    qrCodeDiv.innerHTML = '';
    new QRCode(qrCodeDiv, {
      text: url,
      width: 150,
      height: 150,
      colorDark: cardData.color,
      colorLight: '#ffffff',
      correctLevel: QRCode.CorrectLevel.H
    });

    showToast('Link generated!');
  }

  async function checkUrlForSharedCard() {
    const params = new URLSearchParams(window.location.search);
    const cardId = params.get('card');
    if (!cardId) return;

    try {
      const docRef = doc(collection(db, 'cards'), cardId);
      const docSnap = await getDoc(docRef);
      if (!docSnap.exists()) return;

      cardData = { ...cardData, ...docSnap.data() };
      nameInput.value = cardData.name;
      professionInput.value = cardData.profession;
      servicesInput.value = cardData.services.join(', ');
      whatsappInput.value = cardData.whatsapp;
      locationInput.value = cardData.location;
      hoursInput.value = cardData.hours;
      templateSelect.value = cardData.template;
      colorInput.value = cardData.color;

      updateCardPreview();
      showToast('Loaded shared card');
    } catch (e) {
      console.error('Error loading card:', e);
    }
  }

  function copyShareLink() {
    if (!shareLink.value) return;
    navigator.clipboard.writeText(shareLink.value)
      .then(() => showToast('Link copied!'))
      .catch(() => showToast('Copy failed.'));
  }

  async function downloadCardAsImage() {
    try {
      const clone = cardPreview.cloneNode(true);
      clone.style.transform = 'none';
      document.body.appendChild(clone);
      const canvas = await html2canvas(clone, { scale: 2, useCORS: true });
      document.body.removeChild(clone);

      const link = document.createElement('a');
      link.download = `${(cardData.name || 'Card').replace(/\s+/g, '_')}_card.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();

      showToast('Image downloaded!');
    } catch (err) {
      console.error('Error downloading image:', err);
      showToast('Failed to download image.');
    }
  }

  nameInput.addEventListener('input', () => { cardData.name = nameInput.value; updateCardPreview(); });
  professionInput.addEventListener('input', () => { cardData.profession = professionInput.value; updateCardPreview(); });
  servicesInput.addEventListener('input', () => { cardData.services = servicesInput.value.split(',').map(s => s.trim()).filter(Boolean); updateCardPreview(); });
  whatsappInput.addEventListener('input', () => { cardData.whatsapp = whatsappInput.value; updateCardPreview(); });
  locationInput.addEventListener('input', () => { cardData.location = locationInput.value; updateCardPreview(); });
  hoursInput.addEventListener('input', () => { cardData.hours = hoursInput.value; updateCardPreview(); });
  templateSelect.addEventListener('change', () => { cardData.template = templateSelect.value; updateCardPreview(); });
  colorInput.addEventListener('input', () => { cardData.color = colorInput.value; updateCardPreview(); });
  photoInput.addEventListener('change', handlePhotoUpload);
  saveBtn.addEventListener('click', saveCardData);
  generateBtn.addEventListener('click', generateShareLink);
  copyLinkBtn.addEventListener('click', copyShareLink);
  downloadBtn.addEventListener('click', downloadCardAsImage);

  checkUrlForSharedCard();
  updateCardPreview();
});

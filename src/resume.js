// The resume opens over the page. Without JavaScript, or in a new tab, the same links go straight to the PDF.
const box = document.getElementById('resume'), sheet = box.querySelector('.sheet'), img = sheet.querySelector('img'), text = sheet.querySelector('[role=status]'), zoom = box.querySelector('[data-zoom]');
const state = (s, words = '') => { sheet.dataset.state = s; text.textContent = words; img.hidden = s !== 'ready'; zoom.hidden = s !== 'ready'; };
img.onload = () => state('ready');
img.onerror = () => { img.removeAttribute('src'); state('error', 'The preview could not load. You can still download or open the PDF.'); };
const near = on => { sheet.classList.toggle('near', on); zoom.setAttribute('aria-pressed', on); };

export const isOpen = () => box.open;
document.addEventListener('click', e => {
  const a = e.target.closest('a[data-resume]'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey || !box.showModal) return;
  e.preventDefault(); near(false); if (!img.hasAttribute('src')) { state('loading', 'Loading the resume'); img.src = '/resume.webp'; } // a failed load is tried again next time
  box.showModal(); sheet.scrollTop = 0;
});
zoom.onclick = () => near(!sheet.classList.contains('near'));
box.querySelector('[data-close]').onclick = () => box.close();
box.addEventListener('click', e => { if (e.target === box) box.close(); }); // the backdrop

// Quiet nav border once the page scrolls, and the footer year.
(() => {
  const nav = document.querySelector(".nav");
  const onScroll = () => nav && nav.classList.toggle("is-scrolled", window.scrollY > 8);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  const year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();
})();

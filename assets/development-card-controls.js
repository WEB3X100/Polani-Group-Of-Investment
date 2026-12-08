function flipCard(card, showBack, focus) {
  const front = card.querySelector('.polani-card-front');
  const back = card.querySelector('.polani-card-back');
  const button = front.querySelector('button');
  const activeFace = showBack ? back : front;
  const inactiveFace = showBack ? front : back;

  activeFace.inert = false;
  card.toggleAttribute('data-flipped', showBack);
  button.setAttribute('aria-expanded', String(showBack));
  if (focus) (showBack ? back.querySelector('a') : button).focus();
  inactiveFace.inert = true;
}

document.addEventListener('pointerover', (event) => {
  const card = event.target.closest('.polani-property-card');
  if (event.pointerType !== 'mouse' || !card || card.contains(event.relatedTarget) || card.contains(document.activeElement)) return;
  flipCard(card, true, false);
});

document.addEventListener('pointerout', (event) => {
  const card = event.target.closest('.polani-property-card');
  if (event.pointerType !== 'mouse' || !card || card.contains(event.relatedTarget) || card.contains(document.activeElement)) return;
  flipCard(card, false, false);
});

document.addEventListener('click', (event) => {
  const button = event.target.closest('.polani-card-flip, .polani-card-return');
  if (button) flipCard(button.closest('.polani-property-card'), button.classList.contains('polani-card-flip'), true);
});

document.addEventListener('keydown', (event) => {
  const card = event.target.closest('.polani-property-card[data-flipped]');
  if (card && event.key === 'Escape') flipCard(card, false, true);
});

document.addEventListener('focusout', (event) => {
  const card = event.target.closest('.polani-property-card[data-flipped]');
  if (card && !card.contains(event.relatedTarget) && !card.matches(':hover')) flipCard(card, false, false);
});

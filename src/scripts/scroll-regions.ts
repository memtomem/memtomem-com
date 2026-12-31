// A table wider than the column scrolls sideways; keyboard users can only reach that scroll
// if the table takes focus. Expressive Code does the same for its code blocks.
const observer = new ResizeObserver((entries) => {
	for (const { target } of entries) {
		if (target.scrollWidth > target.clientWidth) target.setAttribute('tabindex', '0');
		else target.removeAttribute('tabindex');
	}
});
for (const table of document.querySelectorAll('.sl-markdown-content table')) observer.observe(table);

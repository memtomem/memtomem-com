// "Copy as Markdown" on documents: fetches the page's Markdown copy and puts it on the
// clipboard. The button ships hidden, so without JS (or the Clipboard API) the plain
// link next to it is the way in.
const button = document.querySelector<HTMLButtonElement>('[data-copy-markdown]');

if (button && navigator.clipboard) {
	const text = button.querySelector('span')!;
	const status = document.querySelector('[data-copy-status]');
	let reset: ReturnType<typeof setTimeout> | undefined;
	const load = async () => {
		const response = await fetch(button.dataset.copyMarkdown!);
		if (!response.ok) throw new Error(String(response.status));
		return response.text();
	};
	button.hidden = false;
	button.addEventListener('click', async () => {
		let message = button.dataset.done ?? '';
		try {
			// Safari allows a clipboard write only while the click is being handled, so it gets
			// the pending text rather than waiting for the download first.
			if (typeof ClipboardItem !== 'undefined') {
				await navigator.clipboard.write([new ClipboardItem({ 'text/plain': load().then((body) => new Blob([body], { type: 'text/plain' })) })]);
			} else {
				await navigator.clipboard.writeText(await load());
			}
		} catch {
			message = button.dataset.fail ?? '';
		}
		text.textContent = message;
		if (status) status.textContent = message;
		clearTimeout(reset);
		reset = setTimeout(() => { text.textContent = button.dataset.label ?? ''; }, 2000);
	});
}

// Markdown Editor
class MarkdownEditor {
    constructor() {
        this.markdown = document.getElementById('markdown');
        this.preview = document.getElementById('preview');
        this.charCount = document.getElementById('charCount');
        this.wordCount = document.getElementById('wordCount');
        this.themeToggle = document.getElementById('themeToggle');
        
        this.init();
    }

    init() {
        // Load saved content
        this.loadFromStorage();
        
        // Event listeners
        this.markdown.addEventListener('input', () => this.handleInput());
        this.markdown.addEventListener('scroll', () => this.syncScroll());
        
        // Toolbar buttons
        document.querySelectorAll('.tool-btn').forEach(btn => {
            btn.addEventListener('click', () => this.handleToolbar(btn.dataset.action));
        });
        
        // Theme toggle
        this.themeToggle.addEventListener('click', () => this.toggleTheme());
        
        // Download buttons
        document.getElementById('downloadMd').addEventListener('click', () => this.downloadMarkdown());
        document.getElementById('downloadHtml').addEventListener('click', () => this.downloadHTML());
        document.getElementById('fullscreenBtn').addEventListener('click', () => this.toggleFullscreen());
        
        // Keyboard shortcuts
        this.markdown.addEventListener('keydown', (e) => this.handleShortcuts(e));
        
        // Initial render
        this.handleInput();
        this.loadTheme();
    }

    handleInput() {
        const text = this.markdown.value;
        this.preview.innerHTML = this.parseMarkdown(text);
        this.updateStats(text);
        this.saveToStorage(text);
    }

    parseMarkdown(text) {
        let html = text;

        // Code blocks (must be before inline code)
        html = html.replace(/```(\w+)?\n([\s\S]*?)```/g, (match, lang, code) => {
            return `<pre><code>${this.escapeHtml(code.trim())}</code></pre>`;
        });

        // Inline code
        html = html.replace(/`([^`]+)`/g, '<code>$1</code>');

        // Headers
        html = html.replace(/^### (.*$)/gim, '<h3>$1</h3>');
        html = html.replace(/^## (.*$)/gim, '<h2>$1</h2>');
        html = html.replace(/^# (.*$)/gim, '<h1>$1</h1>');

        // Bold
        html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');

        // Italic
        html = html.replace(/\*(.+?)\*/g, '<em>$1</em>');

        // Strikethrough
        html = html.replace(/~~(.+?)~~/g, '<del>$1</del>');

        // Links
        html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank">$1</a>');

        // Images
        html = html.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1">');

        // Blockquotes
        html = html.replace(/^&gt; (.+)/gim, '<blockquote>$1</blockquote>');
        html = html.replace(/^> (.+)/gim, '<blockquote>$1</blockquote>');

        // Horizontal rule
        html = html.replace(/^---$/gim, '<hr>');

        // Unordered lists
        html = html.replace(/^\- (.+)/gim, '<li>$1</li>');
        html = html.replace(/(<li>.*<\/li>)/s, '<ul>$1</ul>');

        // Ordered lists
        html = html.replace(/^\d+\. (.+)/gim, '<li>$1</li>');

        // Line breaks
        html = html.replace(/\n\n/g, '</p><p>');
        html = html.replace(/\n/g, '<br>');

        // Wrap in paragraphs
        html = '<p>' + html + '</p>';

        // Clean up
        html = html.replace(/<p><\/p>/g, '');
        html = html.replace(/<p>(<h[1-6]>)/g, '$1');
        html = html.replace(/(<\/h[1-6]>)<\/p>/g, '$1');
        html = html.replace(/<p>(<ul>)/g, '$1');
        html = html.replace(/(<\/ul>)<\/p>/g, '$1');
        html = html.replace(/<p>(<blockquote>)/g, '$1');
        html = html.replace(/(<\/blockquote>)<\/p>/g, '$1');
        html = html.replace(/<p>(<pre>)/g, '$1');
        html = html.replace(/(<\/pre>)<\/p>/g, '$1');
        html = html.replace(/<p><hr><\/p>/g, '<hr>');

        return html;
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    updateStats(text) {
        const chars = text.length;
        const words = text.trim() ? text.trim().split(/\s+/).length : 0;
        
        this.charCount.textContent = chars;
        this.wordCount.textContent = words;
    }

    handleToolbar(action) {
        const start = this.markdown.selectionStart;
        const end = this.markdown.selectionEnd;
        const selectedText = this.markdown.value.substring(start, end);
        let replacement = '';

        switch(action) {
            case 'bold':
                replacement = `**${selectedText || 'bold text'}**`;
                break;
            case 'italic':
                replacement = `*${selectedText || 'italic text'}*`;
                break;
            case 'heading':
                replacement = `# ${selectedText || 'Heading'}`;
                break;
            case 'code':
                replacement = `\`${selectedText || 'code'}\``;
                break;
            case 'quote':
                replacement = `> ${selectedText || 'quote'}`;
                break;
            case 'link':
                replacement = `[${selectedText || 'link text'}](url)`;
                break;
            case 'image':
                replacement = `![${selectedText || 'alt text'}](image-url)`;
                break;
            case 'list':
                replacement = `- ${selectedText || 'list item'}`;
                break;
            case 'clear':
                if (confirm('Clear all content?')) {
                    this.markdown.value = '';
                    this.handleInput();
                }
                return;
        }

        this.insertText(replacement, start, end);
    }

    insertText(text, start, end) {
        const before = this.markdown.value.substring(0, start);
        const after = this.markdown.value.substring(end);
        
        this.markdown.value = before + text + after;
        this.markdown.focus();
        this.markdown.selectionStart = this.markdown.selectionEnd = start + text.length;
        
        this.handleInput();
    }

    handleShortcuts(e) {
        if (e.ctrlKey || e.metaKey) {
            switch(e.key.toLowerCase()) {
                case 'b':
                    e.preventDefault();
                    this.handleToolbar('bold');
                    break;
                case 'i':
                    e.preventDefault();
                    this.handleToolbar('italic');
                    break;
            }
        }
    }

    syncScroll() {
        const scrollPercentage = this.markdown.scrollTop / (this.markdown.scrollHeight - this.markdown.clientHeight);
        this.preview.scrollTop = scrollPercentage * (this.preview.scrollHeight - this.preview.clientHeight);
    }

    saveToStorage(text) {
        localStorage.setItem('markdownContent', text);
    }

    loadFromStorage() {
        const saved = localStorage.getItem('markdownContent');
        if (saved) {
            this.markdown.value = saved;
        }
    }

    toggleTheme() {
        const current = document.documentElement.getAttribute('data-theme');
        const newTheme = current === 'dark' ? 'light' : 'dark';
        
        document.documentElement.setAttribute('data-theme', newTheme);
        this.themeToggle.textContent = newTheme === 'dark' ? '☀️' : '🌙';
        localStorage.setItem('markdownTheme', newTheme);
    }

    loadTheme() {
        const theme = localStorage.getItem('markdownTheme') || 'light';
        document.documentElement.setAttribute('data-theme', theme);
        this.themeToggle.textContent = theme === 'dark' ? '☀️' : '🌙';
    }

    downloadMarkdown() {
        const text = this.markdown.value;
        const blob = new Blob([text], { type: 'text/markdown' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'document.md';
        a.click();
        URL.revokeObjectURL(url);
    }

    downloadHTML() {
        const html = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Markdown Document</title>
    <style>
        body { font-family: Arial, sans-serif; max-width: 800px; margin: 40px auto; padding: 20px; line-height: 1.6; }
        code { background: #f4f4f4; padding: 2px 6px; border-radius: 4px; }
        pre { background: #f4f4f4; padding: 15px; border-radius: 8px; overflow-x: auto; }
        blockquote { border-left: 4px solid #6366f1; padding-left: 15px; color: #666; }
        img { max-width: 100%; }
    </style>
</head>
<body>
${this.preview.innerHTML}
</body>
</html>`;
        
        const blob = new Blob([html], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'document.html';
        a.click();
        URL.revokeObjectURL(url);
    }

    toggleFullscreen() {
        document.body.classList.toggle('fullscreen');
    }
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    new MarkdownEditor();
});

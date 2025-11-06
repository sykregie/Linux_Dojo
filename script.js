// Matrix Background Effect
const canvas = document.getElementById('matrix-bg');
const ctx = canvas.getContext('2d');

canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

const chars = '01010101010101010101010101010101';
const charArray = chars.split('');
const font_size = 14;
const columns = canvas.width / font_size;
const drops = [];

for (let x = 0; x < columns; x++) {
    drops[x] = Math.floor(Math.random() * canvas.height / font_size);
}

function drawMatrix() {
    ctx.fillStyle = 'rgba(10, 10, 10, 0.04)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#00ff88';
    ctx.font = font_size + 'px monospace';

    for (let i = 0; i < drops.length; i++) {
        const text = charArray[Math.floor(Math.random() * charArray.length)];
        ctx.fillText(text, i * font_size, drops[i] * font_size);

        if (drops[i] * font_size > canvas.height && Math.random() > 0.975) {
            drops[i] = 0;
        }

        drops[i]++;
    }
}

setInterval(drawMatrix, 50);

// Terminal functionality
let fileSystem = JSON.parse(localStorage.getItem('fileSystem')) || {
    home: {
        type: 'dir',
        contents: {
            student: {
                type: 'dir',
                contents: {
                    'readme.txt': {
                        type: 'file',
                        content: 'Welcome to LinuxDojo!\nType cat readme.txt to see this.'
                    }
                }
            }
        }
    }
};
let currentDir = localStorage.getItem('currentDir') || '/home/student';
let isTerminalOpen = false;
let currentInput = '';

function getPrompt() {
    let displayDir = currentDir.replace('/home/student', '~');
    return `student@linuxdojo:${displayDir}$ `;
}

function saveState() {
    localStorage.setItem('fileSystem', JSON.stringify(fileSystem));
    localStorage.setItem('currentDir', currentDir);
}

function getContents(path) {
    let parts = path.split('/').filter(p => p);
    let curr = fileSystem;
    for (let part of parts) {
        if (!curr || !curr[part] || curr[part].type !== 'dir') return null;
        curr = curr[part].contents;
    }
    return curr;
}

function resolvePath(path) {
    if (!path) return currentDir;
    if (path === '~') return '/home/student';
    if (path.startsWith('~/')) path = '/home/student' + path.slice(1);
    let absolute = path.startsWith('/') ? path : currentDir + (currentDir === '/' ? '' : '/') + path;
    let parts = absolute.split('/').filter(p => p !== '.');
    let resolved = [];
    for (let part of parts) {
        if (part === '..') {
            if (resolved.length > 0) resolved.pop();
        } else if (part) {
            resolved.push(part);
        }
    }
    let resPath = resolved.length === 0 ? '/' : '/' + resolved.join('/');
    return getContents(resPath) ? resPath : null;
}

function createPromptSpan() {
    let span = document.createElement('span');
    span.className = 'prompt';
    span.textContent = getPrompt();
    return span;
}

function createInputSpan() {
    let span = document.createElement('span');
    span.id = 'currentInput';
    span.contentEditable = true;
    span.style.display = 'inline-block';
    span.style.minWidth = '1px';
    span.style.outline = 'none';
    return span;
}

function updateInputSpan() {
    const inputSpan = document.getElementById('currentInput');
    if (inputSpan) {
        inputSpan.textContent = currentInput;
        const range = document.createRange();
        const sel = window.getSelection();
        range.selectNodeContents(inputSpan);
        range.collapse(false);
        sel.removeAllRanges();
        sel.addRange(range);
    }
}

function executeCommand(command) {
    const terminalOutput = document.getElementById('terminalOutput');
    let output = '';
    const cmd = command.toLowerCase();

    if (cmd === 'exit') {
        closeTerminal();
        return;
    } else if (cmd === 'help') {
        output = 'Available commands: ls, cd, pwd, mkdir, touch, cat, rm, cp, mv, ln, find, du, df, tree, file, stat, wc, head, tail, chmod, chown, chgrp, id, whoami, umask, getfacl, ps, top, kill, jobs, fg, bg, nice, grep, sed, awk, cut, sort, uniq, tr, diff, paste, tee, uname, who, uptime, free, hostname, date, env, ping, netstat, curl, wget, ifconfig, ip, echo, man, history, clear';
    } else if (cmd === 'ls') {
        let cont = getContents(currentDir);
        output = Object.keys(cont).join(' ');
    } else if (cmd === 'cd') {
        let target = command.split(' ').slice(1).join(' ');
        let newDir = resolvePath(target);
        if (newDir) {
            currentDir = newDir;
            saveState();
        } else {
            output = 'No such directory';
        }
    } else if (cmd === 'pwd') {
        output = currentDir;
    } else if (cmd === 'mkdir') {
        let name = command.split(' ').slice(1).join(' ');
        if (name) {
            let cont = getContents(currentDir);
            cont[name] = {type: 'dir', contents: {}};
            saveState();
        } else {
            output = 'Usage: mkdir <name>';
        }
    } else if (cmd === 'touch') {
        let name = command.split(' ').slice(1).join(' ');
        if (name) {
            let cont = getContents(currentDir);
            cont[name] = {type: 'file', content: ''};
            saveState();
        } else {
            output = 'Usage: touch <name>';
        }
    } else if (cmd === 'cat') {
        let name = command.split(' ').slice(1).join(' ');
        if (name) {
            let cont = getContents(currentDir);
            if (cont[name] && cont[name].type === 'file') {
                output = cont[name].content;
            } else {
                output = 'No such file';
            }
        } else {
            output = 'Usage: cat <file>';
        }
    } else if (cmd === 'rm') {
        let name = command.split(' ').slice(1).join(' ');
        if (name) {
            let cont = getContents(currentDir);
            if (cont[name]) {
                delete cont[name];
                saveState();
            } else {
                output = 'No such file or directory';
            }
        } else {
            output = 'Usage: rm <name>';
        }
    } else if (cmd === 'cp') {
        let [src, dest] = command.split(' ').slice(1);
        if (src && dest) {
            let cont = getContents(currentDir);
            if (cont[src]) {
                cont[dest] = {...cont[src]};
                saveState();
            } else {
                output = 'No such file or directory';
            }
        } else {
            output = 'Usage: cp <src> <dest>';
        }
    } else if (cmd === 'mv') {
        let [src, dest] = command.split(' ').slice(1);
        if (src && dest) {
            let cont = getContents(currentDir);
            if (cont[src]) {
                cont[dest] = cont[src];
                delete cont[src];
                saveState();
            } else {
                output = 'No such file or directory';
            }
        } else {
            output = 'Usage: mv <src> <dest>';
        }
    } else if (cmd === 'ln') {
        let [target, link] = command.split(' ').slice(1);
        if (target && link) {
            let cont = getContents(currentDir);
            if (cont[target]) {
                cont[link] = cont[target]; // Simple hard link simulation
                saveState();
            } else {
                output = 'No such file or directory';
            }
        } else {
            output = 'Usage: ln <target> <link>';
        }
    } else if (cmd === 'find') {
        output = 'find: Simulated search';
    } else if (cmd === 'du') {
        output = 'du: Simulated disk usage';
    } else if (cmd === 'df') {
        output = 'df: Simulated disk free';
    } else if (cmd === 'tree') {
        output = 'tree: Simulated tree structure';
    } else if (cmd === 'file') {
        output = 'file: Simulated file type';
    } else if (cmd === 'stat') {
        output = 'stat: Simulated file stats';
    } else if (cmd === 'wc') {
        output = 'wc: Simulated word count';
    } else if (cmd === 'head') {
        output = 'head: Simulated first lines';
    } else if (cmd === 'tail') {
        output = 'tail: Simulated last lines';
    } else if (cmd === 'chmod') {
        output = 'chmod: Simulated permission change';
    } else if (cmd === 'chown') {
        output = 'chown: Simulated owner change';
    } else if (cmd === 'chgrp') {
        output = 'chgrp: Simulated group change';
    } else if (cmd === 'id') {
        output = 'id: Simulated user ID';
    } else if (cmd === 'whoami') {
        output = 'whoami: Simulated current user';
    } else if (cmd === 'umask') {
        output = 'umask: Simulated mask';
    } else if (cmd === 'getfacl') {
        output = 'getfacl: Simulated ACL';
    } else if (cmd === 'ps') {
        output = 'ps: Simulated processes';
    } else if (cmd === 'top') {
        output = 'top: Simulated top';
    } else if (cmd === 'kill') {
        output = 'kill: Simulated kill';
    } else if (cmd === 'jobs') {
        output = 'jobs: Simulated jobs';
    } else if (cmd === 'fg') {
        output = 'fg: Simulated foreground';
    } else if (cmd === 'bg') {
        output = 'bg: Simulated background';
    } else if (cmd === 'nice') {
        output = 'nice: Simulated nice';
    } else if (cmd === 'grep') {
        output = 'grep: Simulated grep';
    } else if (cmd === 'sed') {
        output = 'sed: Simulated sed';
    } else if (cmd === 'awk') {
        output = 'awk: Simulated awk';
    } else if (cmd === 'cut') {
        output = 'cut: Simulated cut';
    } else if (cmd === 'sort') {
        output = 'sort: Simulated sort';
    } else if (cmd === 'uniq') {
        output = 'uniq: Simulated uniq';
    } else if (cmd === 'tr') {
        output = 'tr: Simulated tr';
    } else if (cmd === 'diff') {
        output = 'diff: Simulated diff';
    } else if (cmd === 'paste') {
        output = 'paste: Simulated paste';
    } else if (cmd === 'tee') {
        output = 'tee: Simulated tee';
    } else if (cmd === 'uname') {
        output = 'uname: Simulated uname';
    } else if (cmd === 'who') {
        output = 'who: Simulated who';
    } else if (cmd === 'uptime') {
        output = 'uptime: Simulated uptime';
    } else if (cmd === 'free') {
        output = 'free: Simulated free';
    } else if (cmd === 'hostname') {
        output = 'hostname: Simulated hostname';
    } else if (cmd === 'date') {
        output = 'date: Simulated date';
    } else if (cmd === 'env') {
        output = 'env: Simulated env';
    } else if (cmd === 'ping') {
        output = 'ping: Simulated ping';
    } else if (cmd === 'netstat') {
        output = 'netstat: Simulated netstat';
    } else if (cmd === 'curl') {
        output = 'curl: Simulated curl';
    } else if (cmd === 'wget') {
        output = 'wget: Simulated wget';
    } else if (cmd === 'ifconfig') {
        output = 'ifconfig: Simulated ifconfig';
    } else if (cmd === 'ip') {
        output = 'ip: Simulated ip';
    } else if (cmd === 'echo') {
        output = command.slice(5);
    } else if (cmd === 'man') {
        output = 'man: Simulated man';
    } else if (cmd === 'history') {
        output = commandHistory.join('\n');
    } else if (cmd === 'clear') {
        terminalOutput.innerHTML = '';
        output = '';
    } else {
        output = `Command not found: ${command}`;
    }

    const inputSpan = document.getElementById('currentInput');
    if (inputSpan) {
        inputSpan.remove();
    }

    terminalOutput.appendChild(document.createTextNode(command + '\n'));
    if (output !== '') {
        terminalOutput.appendChild(document.createTextNode(output + '\n\n'));
    } else if (command !== '') {
        terminalOutput.appendChild(document.createTextNode('\n'));
    }

    terminalOutput.appendChild(createPromptSpan());
    terminalOutput.appendChild(createInputSpan());
    terminalOutput.scrollTop = terminalOutput.scrollHeight;
    currentInput = '';
    updateInputSpan();
    saveState();
}

function openLabs() {
    document.querySelector('header').style.display = 'none';
    document.querySelector('.container').style.display = 'none';
    document.getElementById('matrix-bg').style.opacity = '0';
    document.body.style.background = '#000';

    const terminalOutput = document.getElementById('terminalOutput');
    const initial = `Welcome to LinuxDojo Practice Lab
Connected to: Ubuntu 22.04 LTS
Type 'help' for available commands\n\n`;
    terminalOutput.innerHTML = localStorage.getItem('terminalHistory') || initial;

    let lastChild = terminalOutput.lastChild;
    if (lastChild && lastChild.nodeType === 3) lastChild = lastChild.previousSibling;
    if (lastChild && lastChild.className === 'prompt') {
        terminalOutput.appendChild(createInputSpan());
    } else {
        if (terminalOutput.innerHTML.trim() !== '') {
            terminalOutput.appendChild(document.createTextNode('\n'));
        }
        terminalOutput.appendChild(createPromptSpan());
        terminalOutput.appendChild(createInputSpan());
    }

    document.getElementById('terminalModal').style.display = 'flex';
    terminalOutput.scrollTop = terminalOutput.scrollHeight;
    isTerminalOpen = true;
    updateInputSpan();
}

function closeTerminal() {
    isTerminalOpen = false;
    const terminalOutput = document.getElementById('terminalOutput');
    const inputSpan = document.getElementById('currentInput');
    if (inputSpan) {
        inputSpan.remove();
    }
    localStorage.setItem('terminalHistory', terminalOutput.innerHTML);

    document.getElementById('terminalModal').style.display = 'none';
    document.querySelector('header').style.display = 'flex';
    document.querySelector('.container').style.display = 'grid';
    document.getElementById('matrix-bg').style.opacity = '0.1';
    document.body.style.background = 'var(--dark)';
}

document.addEventListener('keydown', function(e) {
    if (!isTerminalOpen) return;
    e.preventDefault();
    const inputSpan = document.getElementById('currentInput');
    if (!inputSpan) return;

    if (e.key === 'Enter') {
        const command = currentInput.trim();
        executeCommand(command);
    } else if (e.key === 'Backspace') {
        if (currentInput.length > 0) {
            currentInput = currentInput.slice(0, -1);
            updateInputSpan();
        }
    } else if (e.key.length === 1 && !e.ctrlKey && !e.altKey && !e.metaKey) {
        currentInput += e.key;
        updateInputSpan();
    }
});

function startLab(labId) {
    document.querySelector('header').style.display = 'none';
    document.querySelector('.container').style.display = 'none';
    document.getElementById('matrix-bg').style.opacity = '0';
    document.body.style.background = '#000';

    const labNames = {
        'linux-fundamentals-1': 'File System Navigation',
        'process-management-1': 'Process Management',
        'file-permissions-1': 'File Permissions & Ownership',
        'text-processing-1': 'Text Processing with grep & sed'
    };

    const terminalOutput = document.getElementById('terminalOutput');
    terminalOutput.innerHTML = `Welcome to LinuxDojo Terminal Environment
Connected to: Ubuntu 22.04 LTS
Lab: ${labNames[labId] || 'Linux Lab'}
Type 'help' for available commands\n\n`;

    terminalOutput.appendChild(createPromptSpan());
    terminalOutput.appendChild(createInputSpan());

    document.getElementById('terminalModal').style.display = 'flex';
    terminalOutput.scrollTop = terminalOutput.scrollHeight;
    isTerminalOpen = true;
    currentInput = '';
    updateInputSpan();
}

// Add fade-in animation to elements when they come into view
const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('fade-in');
        }
    });
});

document.querySelectorAll('.lab-card').forEach(card => {
    observer.observe(card);
});

window.addEventListener('load', () => {
    document.querySelector('.welcome-banner').classList.add('fade-in');
});

// Accordion functionality
document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.accordion-header').forEach(header => {
        header.onclick = function() {
            toggleAccordion(this);
        };
    });
});

function toggleAccordion(header) {
    console.log("Toggling accordion for:", header.textContent); // Debug log
    const content = header.nextElementSibling;
    if (content.style.display === 'none' || content.style.display === '') {
        content.style.display = 'block';
    } else {
        content.style.display = 'none';
    }
}

// Modal functions (assumed from previous context)
function showProfile() {
    document.getElementById('profileModal').style.display = 'block';
}

function closeModal(modalId) {
    document.getElementById(modalId).style.display = 'none';
}

function updateTrack(track) {
    // Placeholder for track update logic
    console.log("Track updated to:", track);
}
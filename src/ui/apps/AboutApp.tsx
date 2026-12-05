import { machine } from "../../vm/machine";
import { useMachineStatus } from "../hooks";
import { formatSize, runInTerminal, openEditor } from "../actions";
import { HOME } from "../../vm/guestfs";

export function AboutApp() {
    const status = useMachineStatus();
    const m = machine.manifest;
    const b = machine.bootStats;
    const ready = status.phase === "ready";
    const cmd = (c: string) => (
        <button className="cmd" disabled={!ready} onClick={() => runInTerminal(c)} title="Esegui questo comando nel terminale">
            <code>{c}</code>
        </button>
    );
    return (
        <div className="app-about scroll">
            <h2>TuxLab — un vero Linux nel browser</h2>
            <p>
                Questo è <b>Debian GNU/Linux 12 (bookworm), architettura i386 a 32 bit</b> che gira nel browser grazie
                all’emulatore x86 <a href="https://github.com/copy/v86" target="_blank" rel="noreferrer">v86</a> (WebAssembly).
                Puoi imparare programmazione di sistema, C/C++, assembly x86 a 32 bit e comandi Linux senza installare nulla. I comandi (<code>as</code>, <code>ld</code>, <code>gcc</code>, <code>g++</code>, <code>make</code>, <code>gdb</code>,
                <code>objdump</code>...) sono veri programmi Linux: risultati, errori e codici di uscita sono quelli di Debian i386.
                I temi Ubuntu, Kali e Fedora cambiano solo i colori.
            </p>

            <h3>Laboratorio 1: operazioni sui bit in C/C++</h3>
            <p>Apri <a href="#" onClick={e => { e.preventDefault(); openEditor(HOME + "/LTHT/Lab1/Lab1-template.cpp"); }}>~/LTHT/Lab1/Lab1-template.cpp</a>, modificalo e premi <b>▶ Compila ed esegui</b> (F5), oppure digita:</p>
            {cmd("cd ~/LTHT/Lab1 && g++ Lab1-template.cpp -o lab1 && ./lab1")}
            <p className="muted small">Per un file C usa <code>gcc</code> (più rapido di <code>g++</code> + <code>&lt;iostream&gt;</code> nella macchina virtuale):</p>
            {cmd("cd ~/LTHT/Lab1 && gcc bits.c -o bits && ./bits")}

            <h3>Lab 2 - Assembly AT&amp;T 32-bit</h3>
            {cmd("cd ~/LTHT/Lab2 && as -o example.o example.s && ld -o example example.o && ./example")}
            {cmd("cd ~/LTHT/Lab2 && as -o echo.o echo.s && ld -o echo echo.o && ./echo")}
            {cmd("objdump -d ~/LTHT/Lab2/example")}
            {cmd("cd ~/LTHT/Lab2 && gdb ./example")}
            <p className="muted small">In gdb: <code>break _start</code>, <code>run</code>, <code>stepi</code>, <code>info registers</code>, <code>x/s &amp;output</code>, <code>quit</code>.</p>

            <h3>Scorciatoie</h3>
            <ul className="small">
                <li>Terminal: Ctrl+C interrompe, Ctrl+D termina l’input (EOF), Ctrl+Z sospende (poi <code>fg</code>), ↑/↓ per la cronologia, Tab per completare.</li>
                <li>Copia e incolla nel terminale: Ctrl+Shift+C / Ctrl+Shift+V. Dimensione del testo: Ctrl+= / Ctrl+-.</li>
                <li>Editor: Ctrl+S salva, F5 o Ctrl+Invio compila ed esegui, Ctrl+F cerca, Ctrl+Z annulla.</li>
                <li>File: F2 rinomina, Canc elimina, Ctrl+H mostra i file nascosti. Trascina per spostare o caricare.</li>
            </ul>

            <h3>Informazioni sulla macchina</h3>
            <table className="kv small">
                <tbody>
                    <tr><td>Stato</td><td>{status.message}</td></tr>
                    <tr><td>Versione dell’immagine</td><td className="mono">{m ? `${m.version} (${m.created.slice(0, 10)})` : "?"}</td></tr>
                    <tr><td>Dimensioni dell’immagine</td><td>{m ? `${m.files} file, ${formatSize(m.size)} (compresso ${formatSize(m.compressed)}, scaricato su richiesta)` : "?"}</td></tr>
                    <tr><td>RAM della macchina virtuale</td><td>{machine.settings.memoryMB} MB</td></tr>
                    <tr><td>Ultimo avvio</td><td>{b ? `${(b.totalMs / 1000).toFixed(2)} s (${b.mode === "restore" ? "ripristino da istantanea" : "avvio a freddo"})` : "-"}</td></tr>
                    {b && <tr><td>Dettagli (ms)</td><td className="mono">{Object.entries(b.detail).map(([k, v]) => `${k}=${v}`).join("  ")}</td></tr>}
                </tbody>
            </table>

            <h3>Codice sorgente e licenze</h3>
            <ul className="small">
                <li>v86 (BSD-2-Clause) - emulatore x86, © Fabian Hemmer e collaboratori. SeaBIOS (LGPLv3), VGABIOS (LGPLv2.1).</li>
                <li>Debian GNU/Linux 12 - ogni pacchetto ha la propria licenza, vedi <code>/usr/share/doc/*/copyright</code> nella macchina virtuale.
                    Kernel Linux (GPLv2). Il codice sorgente è disponibile su <a href="https://sources.debian.org/" target="_blank" rel="noreferrer">sources.debian.org</a> e snapshot.debian.org.</li>
                <li>xterm.js (MIT), CodeMirror 6 (MIT), React (MIT), fflate (MIT), Workbox (MIT).</li>
                <li>TuxLab è sviluppato da <a href="https://github.com/h2n07" target="_blank" rel="noreferrer">h2n07</a>; codice sorgente su <a href="https://github.com/h2n07/tuxlab" target="_blank" rel="noreferrer">github.com/h2n07/tuxlab</a> (MIT).</li>
                <li>Non è un prodotto di Debian, Canonical, Offensive Security o Red Hat. I temi riprendono solo i colori.</li>
            </ul>
        </div>
    );
}

export function LogApp() {
    useMachineStatus();
    return (
        <div className="app-log">
            <div className="toolbar small">
                <span className="muted">Registro della porta seriale ttyS0 (messaggi del kernel all’avvio a freddo e agente di controllo)</span>
            </div>
            <pre className="log scroll">{machine.serialLog || "(vuoto: la macchina è stata ripristinata da un’istantanea, senza registro di avvio)"}</pre>
        </div>
    );
}

# TuxLab in italiano

TuxLab è un piccolo ambiente didattico che avvia Debian 12 a 32 bit nel browser. Include un terminale, un gestore file e un editor per esercitarsi con Linux, C/C++ e assembly x86 senza installare una VM.

Questa versione traduce il desktop web, le impostazioni, la guida, le finestre di conferma e i messaggi dell’applicazione. Non modifica l’immagine di Debian, la lingua dei programmi nel terminale o gli esercizi originali in `~/LTHT`.

## Avvio in locale

1. Esegui `npm ci`.
2. Prepara l’immagine Debian con `npm run image`. Segui i [prerequisiti del progetto originale](README.md) per questa fase.
3. Esegui `npm run dev` e apri l’indirizzo indicato da Vite. Per compilare la versione di produzione, usa `npm run build`.

Per un laboratorio senza accesso a Internet, verifica l’avvio sul portatile che userete e scarica prima l’immagine da **Impostazioni → Progetti e dati**. La macchina virtuale usa il relay pubblico di v86 per impostazione predefinita. Puoi disattivarlo da **Impostazioni → Macchina virtuale → Disattiva la rete**, poi applicare la modifica e riavviare.

[Documentazione originale in inglese](README.md) · [Documentazione originale in vietnamita](README.vi.md)

Progetto originale: [h2n07/tuxlab](https://github.com/h2n07/tuxlab), di Nguyễn Chí Hải, [licenza MIT](LICENSE). I componenti di terze parti mantengono le proprie licenze.

## Pubblicazione su GitHub Pages

In **Settings → Pages**, seleziona **GitHub Actions** come sorgente. In **Actions → Deploy TuxLab to Pages** puoi avviare il workflow da **Run workflow** sul ramo `main`. Il workflow pubblica `dist/`, non i sorgenti TypeScript, e include una versione fissata dell’immagine Debian originale. Non occorre caricare o ricostruire l’immagine sul proprio computer.

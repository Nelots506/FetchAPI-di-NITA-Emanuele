const GATEWAY_URL = 'gateway.php';

// Questa variabile globale simulerà la sessione del browser (es. LocalStorage)
let sessionToken = null;

// 0. CHIAMA API PUBBLICA (tutti o recenti)
async function chiamaAPI(rotta) {
    const display = document.getElementById('display');
    display.innerHTML = "<div class='loading'>Caricamento in corso...</div>";

    try {
        const risposta = await fetch(`api.php/${rotta}`);
        const dati = await risposta.json();

        if (!risposta.ok) {
            display.innerHTML = `<div class='error'><b>Errore:</b> ${dati.errore || risposta.statusText}</div>`;
            return;
        }

        if (!Array.isArray(dati) || dati.length === 0) {
            display.innerHTML = "<div class='error'>Nessun film trovato.</div>";
            return;
        }

        let html = `<h2 class='titolo-sezione'>Risultati</h2><div class='film-list'>`;
        dati.forEach(film => {
            html += `
                <div class='film'>
                    <strong>${film.titolo}</strong>
                    <small>Regista: ${film.regista} - Cast: ${film.cast} attori</small>
                </div>
            `;
        });
        html += `</div>`;
        display.innerHTML = html;
    } catch (err) {
        display.innerHTML = "<div class='error'>Errore di connessione con il server.</div>";
    }
}

// 1. FUNZIONE DI LOGIN (Invia credenziali via POST)
async function eseguiLogin() {
    const userBox = document.getElementById('username').value;
    const passBox = document.getElementById('password').value;
    const container = document.getElementById('container-tabella');

    try {
        const risposta = await fetch(`${GATEWAY_URL}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: userBox, password: passBox })
        });

        const dati = await risposta.json();

        if (risposta.status === 200) {
            // Salviamo il token ricevuto dal server!
            sessionToken = dati.token;

            // Aggiorniamo la grafica
            document.getElementById('stato-sessione').className = "status-badge status-connected";
            document.getElementById('stato-sessione').innerText = `Autenticato come: ${dati.utente.username} (${dati.utente.ruolo})`;
            document.getElementById('area-login').style.display = "none";
            document.getElementById('btn-logout').style.display = "inline-block";
            container.innerHTML = `<p style="color: green;"><b>${dati.messaggio}</b> Ora puoi richiedere i film.</p>`;
        } else {
            container.innerHTML = `<div class="error-box"><b>Errore di Login:</b> ${dati.errore}</div>`;
        }
    } catch (err) {
        container.innerHTML = "<div class='error-box'>Impossibile contattare il servizio di autenticazione.</div>";
    }
}

// 2. RECUPERO RISORSA PROTETTA (Invia il Token nell'header Authorization)
async function richiediFilm() {
    const container = document.getElementById('container-tabella');
    container.innerHTML = "<em>Interrogando il Gateway sicuro...</em>";

    try {
        const risposta = await fetch(`${GATEWAY_URL}/film`, {
            method: 'GET',
            headers: {
                // Sfruttiamo lo standard HTTP inserendo il token nell'header di Authorization
                'Authorization': `Bearer ${sessionToken}`
            }
        });

        const rispostaOggetto = await risposta.json();

        if (risposta.status === 200) {
            const elencoFilm = rispostaOggetto.data;
            let htmlTabella = `<p><small>Provenienza dei dati: <b>${rispostaOggetto.servizio_origine}</b></small></p><table class="api-table"><thead><tr><th>ID</th><th>Titolo</th><th>Regista</th><th>Cast</th></tr></thead><tbody>`;

            elencoFilm.forEach(film => {
                htmlTabella += `<tr><td><b>#${film.id}</b></td><td>${film.titolo}</td><td>${film.regista}</td><td>${film.cast} attori</td></tr>`;
            });

            htmlTabella += `</tbody></table>`;
            container.innerHTML = htmlTabella;
        } else {
            // Qui vedremo l'errore 401 generato dal Gateway se il token non c'è o è scaduto
            container.innerHTML = `
                <div class="error-box">
                    <h3>Errore HTTP ${risposta.status} (Non Autorizzato)</h3>
                    <p>${rispostaOggetto.errore}</p>
                </div>
            `;
        }
    } catch (err) {
        container.innerHTML = "<div class='error-box'>Errore di connessione con l'infrastruttura.</div>";
    }
}

// 3. LOGOUT (Svuota il token locale)
function eseguiLogout() {
    sessionToken = null; // Distruggiamo il token
    document.getElementById('stato-sessione').className = "status-badge status-disconnected";
    document.getElementById('stato-sessione').innerText = "Non autenticato";
    document.getElementById('area-login').style.display = "block";
    document.getElementById('btn-logout').style.display = "none";
    document.getElementById('container-tabella').innerHTML = "<p>Sessione chiusa. Ti sei disconnesso correttamente.</p>";
    document.getElementById('username').value = "";
    document.getElementById('password').value = "";
}
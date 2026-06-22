const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('./cifras.db');

// 1. A Roda de Notas (Escala Cromática com 12 semitons)
const NOTAS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

// 2. FUNÇÃO MÁGICA: Transpõe a cifra do Tom Original para o Tom Desejado
function transporChordPro(textoCifra, tomOriginal, tomDesejado) {
    // Descobre a posição (index) do tom original e do tom desejado na nossa lista
    const idxOriginal = NOTAS.indexOf(tomOriginal.toUpperCase());
    const idxDesejado = NOTAS.indexOf(tomDesejado.toUpperCase());
    
    // Se não encontrar alguma das notas, retorna o texto original por segurança
    if (idxOriginal === -1 || idxDesejado === -1) return textoCifra;
    
    // Calcula quantos semitons de distância existem entre os dois tons
    let diferenca = idxDesejado - idxOriginal;

    // Expressão regular para encontrar tudo o que está dentro de [colchetes]
    return textoCifra.replace(/\[([A-G][#b]?[m]?[0-9]?[^\d]*?)\]/g, (match, acorde) => {
        
        // Separa a nota fundamental (ex: 'C#') do resto do acorde (ex: 'm7', '9')
        let notaFundamental = acorde.match(/^[A-G][#b]?/)[0];
        let restoDoAcorde = acorde.substring(notaFundamental.length);
        
        // Trata bemóis (Bb vira A#, por exemplo, para achar na nossa lista)
        if (notaFundamental.endsWith('b')) {
            // Conversão simples de bemol para sustenido
            const converteBemol = { 'Db':'C#', 'Eb':'D#', 'Gb':'F#', 'Ab':'G#', 'Bb':'A#' };
            notaFundamental = converteBemol[notaFundamental] || notaFundamental;
        }

        // Acha a posição da nota do acorde atual na nossa lista
        let idxNotaAtual = NOTAS.indexOf(notaFundamental);
        
        if (idxNotaAtual !== -1) {
            // Calcula a nova posição somando a diferença de tom
            let novoIdx = (idxNotaAtual + diferenca) % 12;
            if (novoIdx < 0) novoIdx += 12; // Garante que não dê número negativo
            
            // Monta o novo acorde transposto
            return `[${NOTAS[novoIdx]}${restoDoAcorde}]`;
        }
        
        return match; // Se falhar, mantém o acorde como estava
    });
}

// 3. Execução do Banco de Dados
db.serialize(() => {
    // Buscando a música 'Anunciação' (que está em G no banco)
    const querySQL = `
        SELECT m.titulo, a.nome_artista, m.tom_original, m.conteudo_cifra
        FROM musicas m
        JOIN artistas a ON m.artista_id = a.id
        WHERE m.id = 1
    `;

    db.get(querySQL, (err, linha) => {
        if (err || !linha) return;

        // DEFINA AQUI O TOM QUE VOCÊ QUER ESCUTAR A MÚSICA!
        // O original é 'G'. Vamos pedir para transpor para 'A' (Lá Maior)
        const TOM_QUE_EU_QUERO = 'A'; 

        const cifraTransposta = transporChordPro(linha.conteudo_cifra, linha.tom_original, TOM_QUE_EU_QUERO);

        console.log("=========================================");
        console.log(`MÚSICA: ${linha.titulo} - ${linha.nome_artista}`);
        console.log(`TOM ORIGINAL: ${linha.tom_original} -> TOM ATUAL: ${TOM_QUE_EU_QUERO}`);
        console.log("-----------------------------------------");
        console.log("CIFRA ORIGINAL NO BANCO:");
        console.log(linha.conteudo_cifra);
        console.log("-----------------------------------------");
        console.log(`CIFRA TRANSPOSTA PARA [${TOM_QUE_EU_QUERO}]:`);
        console.log(cifraTransposta);
        console.log("=========================================");
    });
});

db.close();
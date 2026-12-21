/*
 * Simulatori a pacchetti: all'avvio il motore sostituisce le sue tabelle
 * (mezzi, vestiti, locali, lavori, materie, telefoni...) con quelle del
 * pacchetto scelto nella pagina (window.tabbozSim, resources/packs/<id>.json).
 * Ogni valore mancante resta quello originale del Tabboz.
 * Formato: resources/packs/FORMATO.md. GPL-3.0.
 */

#include "os.h"
#include <string.h>
#include "zarrosim.h"

extern STSCOOTER DiscoMem[];
extern STSCOOTER LavoroMem[];
extern STSCOOTER VestitiMem[];
extern STSCOOTER PalestraMem[];
extern STSCOOTER SizeMem[];
extern int       PezziMem[];

// Chiave di registro (cioe' il salvataggio) del simulatore scelto.
char tabboz_key_name[160] = "Software\\Obscured Truckware\\Tabboz Simulator 32";
// 1 se il pacchetto vuole i soldi in euro.
int pacchetto_euro = 0;

#ifdef TABBOZ_EM
#include <emscripten.h>

// Numero tabelle[tabella][i][campo] (campo NULL: tabelle[tabella][i]), oppure def.
static int num(const char *tabella, int i, const char *campo, int def)
{
    // clang-format off
    return EM_ASM_INT({
        var d = window.tabbozSim && window.tabbozSim.dati;
        var r = d && d.tabelle && d.tabelle[UTF8ToString($0)];
        var x = r ? r[$1] : undefined;
        var v = $2 ? (x && typeof x === 'object' ? x[UTF8ToString($2)] : undefined) : x;
        return typeof v === 'number' ? v : $3;
    }, tabella, i, campo, def);
    // clang-format on
}

// Testo tabelle[tabella][i][campo] copiato in buf, se c'e'.
static void str(const char *tabella, int i, const char *campo, char *buf, int len)
{
    // clang-format off
    EM_ASM({
        var d = window.tabbozSim && window.tabbozSim.dati;
        var r = d && d.tabelle && d.tabelle[UTF8ToString($0)];
        var x = r ? r[$1] : undefined;
        var v = x && typeof x === 'object' ? x[UTF8ToString($2)] : undefined;
        if (typeof v === 'string') stringToUTF8(v, $3, $4);
    }, tabella, i, campo, buf, len);
    // clang-format on
}

// Tabelle con la struttura generica STSCOOTER.
static void generica(const char *t, STSCOOTER *m, int n)
{
    for (int i = 0; i < n; i++)
    {
        m[i].speed = num(t, i, "velocita", m[i].speed);
        m[i].cc = num(t, i, "cilindrata", m[i].cc);
        m[i].xxx = num(t, i, "extra", m[i].xxx);
        m[i].fama = num(t, i, "figosita", m[i].fama);
        m[i].mass = num(t, i, "massa", m[i].mass);
        m[i].prezzo = num(t, i, "prezzo", m[i].prezzo);
        str(t, i, "nome", m[i].nome, sizeof(m[i].nome));
    }
}

void CaricaPacchetto(void)
{
    // clang-format off
    char registro[100] = "";
    EM_ASM({
        var s = window.tabbozSim;
        if (s && s.registro) stringToUTF8(s.registro, $0, $1);
    }, registro, (int)sizeof(registro));
    pacchetto_euro = EM_ASM_INT({
        var d = window.tabbozSim && window.tabbozSim.dati;
        return d && d.valuta === 'euro' ? 1 : 0;
    });
    // clang-format on
    if (registro[0])
    {
        strcpy(tabboz_key_name, "Software\\Obscured Truckware\\");
        strcat(tabboz_key_name, registro);
    }

    // Mezzi (scooter.c)
    for (int i = 0; i < 8; i++)
    {
        NEWSTSCOOTER *m = &ScooterMem[i];
        m->speed = num("mezzi", i, "velocita", m->speed);
        m->marmitta = num("mezzi", i, "marmitta", m->marmitta);
        m->carburatore = num("mezzi", i, "carburatore", m->carburatore);
        m->cc = num("mezzi", i, "cilindrata", m->cc);
        m->filtro = num("mezzi", i, "filtro", m->filtro);
        m->prezzo = num("mezzi", i, "prezzo", m->prezzo);
        m->fama = num("mezzi", i, "figosita", m->fama);
        str("mezzi", i, "nome", m->nome, sizeof(m->nome));
    }
    for (int i = 0; i < 15; i++)
        PezziMem[i] = num("pezzi", i, NULL, PezziMem[i]);

    generica("vestiti", VestitiMem, 18);
    generica("palestra", PalestraMem, 4);
    generica("materie", MaterieMem, 10);

    // Sigarette / svapo (vestiti.c): velocita' = condensato, cilindrata = nicotina
    for (int i = 0; i < 24; i++)
    {
        SizeMem[i].speed = num("fumo", i, "condensato", SizeMem[i].speed);
        SizeMem[i].cc = num("fumo", i, "nicotina", SizeMem[i].cc);
    }
    generica("fumo", SizeMem, 24);

    // Locali (disco.c): velocita' = fuori porta, cilindrata = figosita' minima,
    // extra = reputazione, figosita' = fama, massa = giorno di chiusura
    for (int i = 0; i < 9; i++)
    {
        DiscoMem[i].speed = num("locali", i, "fuori_porta", DiscoMem[i].speed);
        DiscoMem[i].cc = num("locali", i, "selezione", DiscoMem[i].cc);
        DiscoMem[i].xxx = num("locali", i, "reputazione", DiscoMem[i].xxx);
        DiscoMem[i].mass = num("locali", i, "chiuso", DiscoMem[i].mass);
    }
    generica("locali", DiscoMem, 9);

    // Lavori (lavoro.c): velocita' = fuori porta
    for (int i = 0; i < 9; i++)
        LavoroMem[i].speed = num("lavori", i, "fuori_porta", LavoroMem[i].speed);
    generica("lavori", LavoroMem, 9);

    // Telefoni e operatori (telefono.c)
    for (int i = 0; i < 3; i++)
    {
        CellularMem[i].dual = num("telefoni", i, "dual", CellularMem[i].dual);
        CellularMem[i].fama = num("telefoni", i, "figosita", CellularMem[i].fama);
        CellularMem[i].prezzo = num("telefoni", i, "prezzo", CellularMem[i].prezzo);
        str("telefoni", i, "nome", CellularMem[i].nome, sizeof(CellularMem[i].nome));
    }
    for (int i = 0; i < 9; i++)
    {
        STABB *a = &AbbonamentMem[i];
        a->abbonamento = num("operatori", i, "abbonamento", a->abbonamento);
        a->dualonly = num("operatori", i, "solo_dual", a->dualonly);
        a->creditorest = num("operatori", i, "credito", a->creditorest);
        a->fama = num("operatori", i, "figosita", a->fama);
        a->prezzo = num("operatori", i, "prezzo", a->prezzo);
        str("operatori", i, "nome", a->nome, sizeof(a->nome));
    }
}
#else
void CaricaPacchetto(void) {}
#endif

require('dotenv').config();
const express = require('express');
const { createClient } = require('@supabase/supabase-js');

const app = express();
const port = process.env.PORT || 3000;

// Supabase-klient
const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY);

// Inställningar för Express
app.set('view engine', 'ejs');
app.use(express.static('public'))
app.use(express.urlencoded({ extended: true })); // För att läsa formulärdata

// 1. Startsida
app.get('/', (req, res) => {
    res.render('index');
});

// 2. Sida med elevlista
app.get('/students', async (req, res) => {
    const { data: students, error } = await supabase.from('students').select('*');
    
    if (error) {
        console.error("Här är det riktiga Supabase-felet:", error); 
        return res.send("Fel vid hämtning av elever.");
    }
    res.render('students', { students });
});

// 3. Formulär för att lägga till elever
app.get('/add-student', (req, res) => {
    res.render('add-student');
});

app.post('/add-student', async (req, res) => {
    const { name } = req.body;
    const { error } = await supabase.from('students').insert([{ name }]);
    
    if (error) {
        console.error("--- SUPABASE FELMEDDELANDE ---", error); // <-- Lägg till denna rad!
        return res.send("Kunde inte lägga till elev. Kolla din terminal i VS Code!");
    }
    res.redirect('/students');
});

// 4. Sida för att registrera närvaro
app.get('/register-attendance', async (req, res) => {
    const { data: students, error } = await supabase.from('students').select('*');
    if (error) return res.send("Fel vid hämtning av elever.");
    res.render('register-attendance', { students });
});

app.post('/register-attendance', async (req, res) => {
    const { student_id, date, status } = req.body;
    const { error } = await supabase.from('attendance').insert([{ student_id, date, status }]);
    
    if (error) {
        console.error("--- DETTA ÄR FELET I DATABASEN ---", error); // <-- LÄGG TILL DENNA RAD
        return res.send("Kunde inte registrera närvaro. Kolla terminalen i VS Code!");
    }
    res.redirect('/attendance-history');
});

// 5. Sida för att visa närvarohistorik
app.get('/attendance-history', async (req, res) => {
    // Hämtar närvaro och joinar med elevens namn
    const { data: history, error } = await supabase
        .from('attendance')
        .select(`
            id,
            date,
            status,
            students ( name )
        `)
        .order('date', { ascending: false });

    if (error) return res.send("Fel vid hämtning av historik.");
    res.render('attendance-history', { history });
});
// ====== REDIGERA ELEV ======

// 1. Visa formulär för att ändra namn
app.get('/edit-student/:id', async (req, res) => {
    const { id } = req.params;
    const { data: student, error } = await supabase
        .from('students')
        .select('*')
        .eq('id', id)
        .single(); // Hämtar bara en specifik elev

    if (error) return res.send("Kunde inte hitta eleven.");
    res.render('edit-student', { student });
});

// 2. Ta emot det nya namnet från formuläret
app.post('/edit-student/:id', async (req, res) => {
    const { id } = req.params;
    const { name } = req.body;

    const { error } = await supabase
        .from('students')
        .update({ name })
        .eq('id', id);

    if (error) return res.send("Kunde inte uppdatera eleven.");
    res.redirect('/students');
});


// ====== TA BORT ELEV ======

app.post('/delete-student/:id', async (req, res) => {
    const { id } = req.params;

    const { error } = await supabase
        .from('students')
        .delete()
        .eq('id', id);

    if (error) return res.send("Kunde inte ta bort eleven.");
    res.redirect('/students');
});
// Starta servern
app.listen(port, () => {
    console.log(`Servern körs på http://localhost:${port}`);
});
<?php
/**
 * Script de test pour la création de rendez-vous
 * Pour déboguer les problèmes de création
 */

error_reporting(E_ALL);
ini_set('display_errors', 1);

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/models/RendezVous.php';
require_once __DIR__ . '/models/Patient.php';
require_once __DIR__ . '/models/Medecin.php';

echo "<h1>Test de création de rendez-vous</h1>";

// 1. Vérifier la connexion à la base de données
echo "<h2>1. Test de connexion à la base de données</h2>";
try {
    $db = Database::getInstance()->getConnection();
    echo "✅ Connexion à la base de données : <strong>OK</strong><br>";
} catch (Exception $e) {
    echo "❌ Erreur de connexion : " . $e->getMessage() . "<br>";
    die();
}

// 2. Vérifier les patients disponibles
echo "<h2>2. Patients disponibles</h2>";
$patientModel = new Patient();
$patients = $patientModel->readAll();
if ($patients['success']) {
    echo "Nombre de patients : " . count($patients['data']) . "<br>";
    if (count($patients['data']) > 0) {
        echo "<ul>";
        foreach (array_slice($patients['data'], 0, 3) as $p) {
            echo "<li>ID: {$p['id_patient']} - {$p['nom']} {$p['prenom']}</li>";
        }
        echo "</ul>";
    } else {
        echo "⚠️ Aucun patient dans la base !<br>";
    }
} else {
    echo "❌ Erreur : " . $patients['message'] . "<br>";
}

// 3. Vérifier les médecins disponibles
echo "<h2>3. Médecins disponibles</h2>";
$medecinModel = new Medecin();
$medecins = $medecinModel->readAll();
if ($medecins['success']) {
    echo "Nombre de médecins : " . count($medecins['data']) . "<br>";
    if (count($medecins['data']) > 0) {
        echo "<ul>";
        foreach (array_slice($medecins['data'], 0, 3) as $m) {
            echo "<li>ID: {$m['id_medecin']} - Dr. {$m['nom']} {$m['prenom']} ({$m['specialite']})</li>";
        }
        echo "</ul>";
    } else {
        echo "⚠️ Aucun médecin dans la base !<br>";
    }
} else {
    echo "❌ Erreur : " . $medecins['message'] . "<br>";
}

// 4. Test de création d'un rendez-vous
echo "<h2>4. Test de création d'un rendez-vous</h2>";

if (count($patients['data']) > 0 && count($medecins['data']) > 0) {
    $rdvModel = new RendezVous();
    
    // Données de test
    $testData = [
        'id_patient' => $patients['data'][0]['id_patient'],
        'id_medecin' => $medecins['data'][0]['id_medecin'],
        'date_rdv' => date('Y-m-d', strtotime('+7 days')), // Dans 7 jours
        'heure_rdv' => '14:30',
        'duree_minutes' => 30,
        'motif' => 'Test de rendez-vous - Consultation générale',
        'statut' => 'planifie',
        'notes' => 'Rendez-vous créé via le script de test'
    ];
    
    echo "<h3>Données du test :</h3>";
    echo "<pre>" . print_r($testData, true) . "</pre>";
    
    echo "<h3>Création du rendez-vous...</h3>";
    $result = $rdvModel->create($testData);
    
    if ($result['success']) {
        echo "✅ <strong>Rendez-vous créé avec succès !</strong><br>";
        echo "ID du rendez-vous : " . $result['id'] . "<br>";
        echo "Message : " . $result['message'] . "<br>";
    } else {
        echo "❌ <strong>Erreur lors de la création</strong><br>";
        echo "Message : " . $result['message'] . "<br>";
        if (isset($result['error'])) {
            echo "Détails de l'erreur : " . $result['error'] . "<br>";
        }
    }
} else {
    echo "⚠️ Impossible de tester : pas assez de données dans la base<br>";
}

// 5. Vérifier les logs d'erreurs
echo "<h2>5. Logs d'erreurs</h2>";
$logFile = __DIR__ . '/logs/error.log';
if (file_exists($logFile)) {
    $logs = file_get_contents($logFile);
    if (!empty($logs)) {
        $logLines = array_slice(explode("\n", $logs), -10); // 10 dernières lignes
        echo "<pre>" . implode("\n", $logLines) . "</pre>";
    } else {
        echo "✅ Aucune erreur dans les logs<br>";
    }
} else {
    echo "⚠️ Fichier de logs non trouvé<br>";
}

echo "<hr>";
echo "<p><strong>Test terminé</strong></p>";
echo "<p><a href='index.html'>Retour à l'application</a></p>";
?>
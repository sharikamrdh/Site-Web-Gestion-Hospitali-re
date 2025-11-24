<?php
/**
 * Script de test DIRECT pour création de rendez-vous
 * Ce script teste directement l'API sans passer par le JavaScript
 */

error_reporting(E_ALL);
ini_set('display_errors', 1);

echo "<!DOCTYPE html>
<html>
<head>
    <meta charset='UTF-8'>
    <title>Test Création Rendez-vous</title>
    <style>
        body { font-family: Arial; padding: 20px; background: #f5f5f5; }
        .success { background: #d4edda; padding: 15px; border: 1px solid #c3e6cb; color: #155724; margin: 10px 0; border-radius: 5px; }
        .error { background: #f8d7da; padding: 15px; border: 1px solid #f5c6cb; color: #721c24; margin: 10px 0; border-radius: 5px; }
        .info { background: #d1ecf1; padding: 15px; border: 1px solid #bee5eb; color: #0c5460; margin: 10px 0; border-radius: 5px; }
        pre { background: #fff; padding: 10px; border: 1px solid #ddd; overflow-x: auto; }
        h2 { color: #333; border-bottom: 2px solid #007bff; padding-bottom: 5px; }
    </style>
</head>
<body>";

echo "<h1>🧪 TEST DIRECT - Création de Rendez-vous</h1>";

// Test 1 : Vérifier que l'API existe
echo "<h2>1️⃣ Vérification de l'API</h2>";
$apiFile = __DIR__ . '/api/rendez-vous.php';
if (file_exists($apiFile)) {
    echo "<div class='success'>✅ Le fichier API existe : api/rendez-vous.php</div>";
} else {
    echo "<div class='error'>❌ Le fichier API est manquant !</div>";
    die();
}

// Test 2 : Simulation d'une requête POST
echo "<h2>2️⃣ Test de création via POST</h2>";

// Données de test
$testData = [
    'id_patient' => 1,
    'id_medecin' => 1,
    'date_rdv' => date('Y-m-d', strtotime('+7 days')),
    'heure_rdv' => '14:30',
    'duree_minutes' => 30,
    'motif' => 'Test automatique - Consultation de contrôle',
    'statut' => 'planifie',
    'notes' => 'Rendez-vous créé via le script de test direct'
];

echo "<div class='info'><strong>Données envoyées :</strong><pre>" . json_encode($testData, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE) . "</pre></div>";

// Simuler une requête POST
$ch = curl_init();
curl_setopt($ch, CURLOPT_URL, "http://localhost/hospital-management-system/api/rendez-vous.php");
curl_setopt($ch, CURLOPT_POST, 1);
curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($testData));
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_HTTPHEADER, [
    'Content-Type: application/json',
    'Content-Length: ' . strlen(json_encode($testData))
]);

$response = curl_exec($ch);
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
$error = curl_error($ch);
curl_close($ch);

echo "<div class='info'><strong>Code HTTP :</strong> $httpCode</div>";

if ($error) {
    echo "<div class='error'><strong>❌ Erreur cURL :</strong> $error</div>";
} else {
    echo "<div class='success'>✅ Requête envoyée avec succès</div>";
}

echo "<div class='info'><strong>Réponse brute :</strong><pre>" . htmlspecialchars($response) . "</pre></div>";

$result = json_decode($response, true);

if ($result) {
    echo "<div class='info'><strong>Réponse JSON décodée :</strong><pre>" . json_encode($result, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE) . "</pre></div>";
    
    if (isset($result['success']) && $result['success']) {
        echo "<div class='success'><strong>🎉 SUCCÈS !</strong><br>";
        echo "ID du rendez-vous créé : " . $result['id'] . "<br>";
        echo "Message : " . $result['message'] . "</div>";
    } else {
        echo "<div class='error'><strong>❌ ÉCHEC</strong><br>";
        echo "Message : " . ($result['message'] ?? 'Erreur inconnue') . "<br>";
        if (isset($result['error'])) {
            echo "Détails : " . $result['error'];
        }
        echo "</div>";
    }
} else {
    echo "<div class='error'>❌ Impossible de décoder la réponse JSON</div>";
}

// Test 3 : Vérifier les logs
echo "<h2>3️⃣ Logs d'erreurs</h2>";
$logFile = __DIR__ . '/logs/error.log';
if (file_exists($logFile)) {
    $logs = file_get_contents($logFile);
    if (!empty($logs)) {
        $logLines = array_slice(explode("\n", trim($logs)), -15);
        echo "<div class='info'><strong>15 dernières lignes du log :</strong><pre>" . implode("\n", $logLines) . "</pre></div>";
    } else {
        echo "<div class='success'>✅ Aucune erreur dans les logs</div>";
    }
} else {
    echo "<div class='info'>ℹ️ Fichier de logs non trouvé</div>";
}

// Test 4 : Test avec méthode PUT (pour voir si c'est ça le problème)
echo "<h2>4️⃣ Test avec méthode PUT (pour diagnostic)</h2>";

$testDataPut = $testData;
$testDataPut['id_rdv'] = 9999; // ID qui n'existe pas

$chPut = curl_init();
curl_setopt($chPut, CURLOPT_URL, "http://localhost/hospital-management-system/api/rendez-vous.php");
curl_setopt($chPut, CURLOPT_CUSTOMREQUEST, "PUT");
curl_setopt($chPut, CURLOPT_POSTFIELDS, json_encode($testDataPut));
curl_setopt($chPut, CURLOPT_RETURNTRANSFER, true);
curl_setopt($chPut, CURLOPT_HTTPHEADER, [
    'Content-Type: application/json'
]);

$responsePut = curl_exec($chPut);
curl_close($chPut);

echo "<div class='info'><strong>Réponse PUT :</strong><pre>" . htmlspecialchars($responsePut) . "</pre></div>";

$resultPut = json_decode($responsePut, true);
if ($resultPut && isset($resultPut['message'])) {
    if (strpos($resultPut['message'], 'mise à jour') !== false) {
        echo "<div class='info'>ℹ️ Si vous voyez ce message en créant un RDV, c'est que le JavaScript envoie un PUT au lieu d'un POST !</div>";
    }
}

echo "<hr>";
echo "<h2>📊 Résumé du diagnostic</h2>";
echo "<div class='info'>";
echo "<strong>✅ À vérifier :</strong><br>";
echo "1. La requête POST fonctionne ? " . (isset($result['success']) && $result['success'] ? "✅ OUI" : "❌ NON") . "<br>";
echo "2. Les IDs patient/médecin existent ? (Vérifiez dans phpMyAdmin)<br>";
echo "3. Le bouton 'Nouveau RDV' appelle bien saveRendezVous() ?<br>";
echo "4. La console navigateur (F12) montre POST ou PUT ?<br>";
echo "</div>";

echo "<p><a href='index.html'>← Retour à l'application</a></p>";
echo "</body></html>";
?>
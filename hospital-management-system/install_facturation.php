<?php
/**
 * Script d'installation du module Facturation
 * 
 * Exécuter ce script une seule fois pour créer les tables nécessaires
 * URL: http://localhost/hospital-management-system/install_facturation.php
 */

require_once __DIR__ . '/config.php';

echo "<h1>🏥 Installation du Module Facturation</h1>";
echo "<hr>";

try {
    $db = Database::getInstance()->getConnection();
    
    // Lire le fichier SQL
    $sqlFile = __DIR__ . '/database/facturation.sql';
    
    if (!file_exists($sqlFile)) {
        throw new Exception("Le fichier facturation.sql n'existe pas dans le dossier database/");
    }
    
    $sql = file_get_contents($sqlFile);
    
    // Séparer les requêtes
    $queries = array_filter(array_map('trim', explode(';', $sql)));
    
    $success = 0;
    $errors = 0;
    
    echo "<h2>📋 Exécution des requêtes SQL...</h2>";
    echo "<pre style='background: #f4f4f4; padding: 15px; border-radius: 5px; max-height: 400px; overflow-y: auto;'>";
    
    foreach ($queries as $query) {
        if (empty($query) || strpos(trim($query), '--') === 0) {
            continue;
        }
        
        try {
            $db->exec($query);
            
            // Extraire le type d'opération et le nom de la table
            if (preg_match('/CREATE TABLE.*?(\w+)/i', $query, $matches)) {
                echo "✅ Table <strong>{$matches[1]}</strong> créée\n";
            } elseif (preg_match('/INSERT INTO\s+(\w+)/i', $query, $matches)) {
                echo "✅ Données insérées dans <strong>{$matches[1]}</strong>\n";
            } elseif (preg_match('/CREATE INDEX.*?ON\s+(\w+)/i', $query, $matches)) {
                echo "✅ Index créé sur <strong>{$matches[1]}</strong>\n";
            } else {
                echo "✅ Requête exécutée\n";
            }
            
            $success++;
        } catch (PDOException $e) {
            // Ignorer les erreurs "table already exists" et "duplicate key"
            if (strpos($e->getMessage(), 'already exists') !== false || 
                strpos($e->getMessage(), 'Duplicate') !== false) {
                echo "ℹ️ Ignoré (existe déjà)\n";
            } else {
                echo "❌ Erreur: " . htmlspecialchars($e->getMessage()) . "\n";
                $errors++;
            }
        }
    }
    
    echo "</pre>";
    
    echo "<h2>📊 Résumé</h2>";
    echo "<ul>";
    echo "<li>✅ Requêtes réussies: <strong>$success</strong></li>";
    echo "<li>" . ($errors > 0 ? "❌" : "✅") . " Erreurs: <strong>$errors</strong></li>";
    echo "</ul>";
    
    // Vérifier les tables créées
    echo "<h2>📋 Tables de facturation</h2>";
    echo "<table border='1' cellpadding='10' style='border-collapse: collapse;'>";
    echo "<tr style='background: #007bff; color: white;'><th>Table</th><th>Statut</th><th>Lignes</th></tr>";
    
    $tables = ['tarifs', 'assurances', 'patient_assurance', 'factures', 'lignes_facture', 'paiements', 'hospitalisations', 'prescriptions_medicaments', 'examens'];
    
    foreach ($tables as $table) {
        try {
            $stmt = $db->query("SELECT COUNT(*) as count FROM $table");
            $count = $stmt->fetch()['count'];
            echo "<tr><td>$table</td><td style='color: green;'>✅ OK</td><td>$count</td></tr>";
        } catch (PDOException $e) {
            echo "<tr><td>$table</td><td style='color: red;'>❌ Manquante</td><td>-</td></tr>";
        }
    }
    
    echo "</table>";
    
    echo "<h2>✅ Installation terminée!</h2>";
    echo "<p>Le module facturation est maintenant prêt à être utilisé.</p>";
    echo "<p><a href='index.html' style='display: inline-block; padding: 10px 20px; background: #007bff; color: white; text-decoration: none; border-radius: 5px;'>← Retour à l'application</a></p>";
    
} catch (Exception $e) {
    echo "<div style='background: #f8d7da; color: #721c24; padding: 20px; border-radius: 5px;'>";
    echo "<h2>❌ Erreur d'installation</h2>";
    echo "<p>" . htmlspecialchars($e->getMessage()) . "</p>";
    echo "</div>";
}
?>

<style>
body {
    font-family: Arial, sans-serif;
    max-width: 800px;
    margin: 50px auto;
    padding: 20px;
    background: #f5f5f5;
}
h1 {
    color: #007bff;
}
h2 {
    color: #333;
    border-bottom: 2px solid #007bff;
    padding-bottom: 10px;
}
pre {
    white-space: pre-wrap;
    word-wrap: break-word;
}
table {
    width: 100%;
    margin-top: 10px;
}
</style>
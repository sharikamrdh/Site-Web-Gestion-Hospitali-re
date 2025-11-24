<?php
require_once __DIR__ . '/../config.php';

class Consultation {
    private $db;
    private $table = 'consultations';
    
    public function __construct() {
        $this->db = Database::getInstance()->getConnection();
    }
    
    // Créer une consultation
    public function create($data) {
        try {
            $sql = "INSERT INTO {$this->table} 
                    (id_rdv, id_patient, id_medecin, date_consultation, symptomes, diagnostic, 
                     prescription, examens_demandes, observations, poids_kg, taille_cm, 
                     tension_arterielle, temperature_celsius) 
                    VALUES 
                    (:id_rdv, :id_patient, :id_medecin, :date_consultation, :symptomes, :diagnostic, 
                     :prescription, :examens_demandes, :observations, :poids_kg, :taille_cm, 
                     :tension_arterielle, :temperature_celsius)";
            
            $stmt = $this->db->prepare($sql);
            $stmt->execute([
                ':id_rdv' => isset($data['id_rdv']) && !empty($data['id_rdv']) ? (int)$data['id_rdv'] : null,
                ':id_patient' => (int)$data['id_patient'],
                ':id_medecin' => (int)$data['id_medecin'],
                ':date_consultation' => $data['date_consultation'],
                ':symptomes' => isset($data['symptomes']) && !empty($data['symptomes']) ? sanitizeInput($data['symptomes']) : null,
                ':diagnostic' => isset($data['diagnostic']) && !empty($data['diagnostic']) ? sanitizeInput($data['diagnostic']) : null,
                ':prescription' => isset($data['prescription']) && !empty($data['prescription']) ? sanitizeInput($data['prescription']) : null,
                ':examens_demandes' => isset($data['examens_demandes']) && !empty($data['examens_demandes']) ? sanitizeInput($data['examens_demandes']) : null,
                ':observations' => isset($data['observations']) && !empty($data['observations']) ? sanitizeInput($data['observations']) : null,
                ':poids_kg' => isset($data['poids_kg']) && !empty($data['poids_kg']) ? (float)$data['poids_kg'] : null,
                ':taille_cm' => isset($data['taille_cm']) && !empty($data['taille_cm']) ? (float)$data['taille_cm'] : null,
                ':tension_arterielle' => isset($data['tension_arterielle']) && !empty($data['tension_arterielle']) ? sanitizeInput($data['tension_arterielle']) : null,
                ':temperature_celsius' => isset($data['temperature_celsius']) && !empty($data['temperature_celsius']) ? (float)$data['temperature_celsius'] : null
            ]);
            
            return [
                'success' => true,
                'id' => $this->db->lastInsertId(),
                'message' => 'Consultation créée avec succès'
            ];
        } catch(PDOException $e) {
            error_log("Erreur création consultation: " . $e->getMessage());
            
            // Gestion des erreurs de clés étrangères
            if ($e->getCode() == 23000) {
                if (strpos($e->getMessage(), 'id_patient') !== false) {
                    return [
                        'success' => false,
                        'message' => 'Patient invalide ou inexistant'
                    ];
                }
                if (strpos($e->getMessage(), 'id_medecin') !== false) {
                    return [
                        'success' => false,
                        'message' => 'Médecin invalide ou inexistant'
                    ];
                }
                if (strpos($e->getMessage(), 'id_rdv') !== false) {
                    return [
                        'success' => false,
                        'message' => 'Rendez-vous invalide ou inexistant'
                    ];
                }
            }
            
            return [
                'success' => false,
                'message' => 'Erreur lors de la création de la consultation',
                'error' => $e->getMessage()
            ];
        }
    }
    
    // Lire toutes les consultations
    public function readAll($filters = []) {
        try {
            $sql = "SELECT c.*, 
                    CONCAT(p.nom, ' ', p.prenom) as patient_nom,
                    CONCAT(m.nom, ' ', m.prenom) as medecin_nom,
                    s.libelle as specialite
                    FROM {$this->table} c
                    LEFT JOIN patients p ON c.id_patient = p.id_patient
                    LEFT JOIN medecins m ON c.id_medecin = m.id_medecin
                    LEFT JOIN specialites s ON m.id_specialite = s.id_specialite
                    WHERE 1=1";
            
            $params = [];
            
            if (!empty($filters['id_patient'])) {
                $sql .= " AND c.id_patient = :id_patient";
                $params[':id_patient'] = $filters['id_patient'];
            }
            
            if (!empty($filters['id_medecin'])) {
                $sql .= " AND c.id_medecin = :id_medecin";
                $params[':id_medecin'] = $filters['id_medecin'];
            }
            
            $sql .= " ORDER BY c.date_consultation DESC";
            
            $stmt = $this->db->prepare($sql);
            $stmt->execute($params);
            
            return [
                'success' => true,
                'data' => $stmt->fetchAll()
            ];
        } catch(PDOException $e) {
            error_log("Erreur lecture consultations: " . $e->getMessage());
            return [
                'success' => false,
                'message' => 'Erreur lors de la récupération des consultations'
            ];
        }
    }
    
    // Lire une consultation par ID
    public function readOne($id) {
        try {
            $sql = "SELECT c.*, 
                    CONCAT(p.nom, ' ', p.prenom) as patient_nom,
                    p.date_naissance,
                    p.groupe_sanguin,
                    p.allergies,
                    CONCAT(m.nom, ' ', m.prenom) as medecin_nom,
                    s.libelle as specialite
                    FROM {$this->table} c
                    LEFT JOIN patients p ON c.id_patient = p.id_patient
                    LEFT JOIN medecins m ON c.id_medecin = m.id_medecin
                    LEFT JOIN specialites s ON m.id_specialite = s.id_specialite
                    WHERE c.id_consultation = :id";
            $stmt = $this->db->prepare($sql);
            $stmt->execute([':id' => $id]);
            $consultation = $stmt->fetch();
            
            if ($consultation) {
                return [
                    'success' => true,
                    'data' => $consultation
                ];
            } else {
                return [
                    'success' => false,
                    'message' => 'Consultation non trouvée'
                ];
            }
        } catch(PDOException $e) {
            error_log("Erreur lecture consultation: " . $e->getMessage());
            return [
                'success' => false,
                'message' => 'Erreur lors de la récupération de la consultation'
            ];
        }
    }
    
    // Mettre à jour une consultation
    public function update($id, $data) {
        try {
            $sql = "UPDATE {$this->table} SET 
                    symptomes = :symptomes,
                    diagnostic = :diagnostic,
                    prescription = :prescription,
                    examens_demandes = :examens_demandes,
                    observations = :observations,
                    poids_kg = :poids_kg,
                    taille_cm = :taille_cm,
                    tension_arterielle = :tension_arterielle,
                    temperature_celsius = :temperature_celsius
                    WHERE id_consultation = :id";
            
            $stmt = $this->db->prepare($sql);
            $result = $stmt->execute([
                ':id' => $id,
                ':symptomes' => $data['symptomes'] ?? null,
                ':diagnostic' => $data['diagnostic'] ?? null,
                ':prescription' => $data['prescription'] ?? null,
                ':examens_demandes' => $data['examens_demandes'] ?? null,
                ':observations' => $data['observations'] ?? null,
                ':poids_kg' => $data['poids_kg'] ?? null,
                ':taille_cm' => $data['taille_cm'] ?? null,
                ':tension_arterielle' => $data['tension_arterielle'] ?? null,
                ':temperature_celsius' => $data['temperature_celsius'] ?? null
            ]);
            
            return [
                'success' => true,
                'message' => 'Consultation mise à jour avec succès'
            ];
        } catch(PDOException $e) {
            error_log("Erreur mise à jour consultation: " . $e->getMessage());
            return [
                'success' => false,
                'message' => 'Erreur lors de la mise à jour de la consultation'
            ];
        }
    }
    
    // Supprimer une consultation
    public function delete($id) {
        try {
            $sql = "DELETE FROM {$this->table} WHERE id_consultation = :id";
            $stmt = $this->db->prepare($sql);
            $stmt->execute([':id' => $id]);
            
            return [
                'success' => true,
                'message' => 'Consultation supprimée avec succès'
            ];
        } catch(PDOException $e) {
            error_log("Erreur suppression consultation: " . $e->getMessage());
            return [
                'success' => false,
                'message' => 'Erreur lors de la suppression de la consultation'
            ];
        }
    }
    
    // Obtenir l'historique médical d'un patient
    public function getHistoriquePatient($id_patient) {
        try {
            $sql = "SELECT c.*, 
                    CONCAT(m.nom, ' ', m.prenom) as medecin_nom,
                    s.libelle as specialite
                    FROM {$this->table} c
                    LEFT JOIN medecins m ON c.id_medecin = m.id_medecin
                    LEFT JOIN specialites s ON m.id_specialite = s.id_specialite
                    WHERE c.id_patient = :id_patient
                    ORDER BY c.date_consultation DESC";
            
            $stmt = $this->db->prepare($sql);
            $stmt->execute([':id_patient' => $id_patient]);
            
            return [
                'success' => true,
                'data' => $stmt->fetchAll()
            ];
        } catch(PDOException $e) {
            error_log("Erreur lecture historique: " . $e->getMessage());
            return [
                'success' => false,
                'message' => 'Erreur lors de la récupération de l\'historique'
            ];
        }
    }
}
?>
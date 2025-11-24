<?php
require_once __DIR__ . '/../config.php';

class RendezVous {
    private $db;
    private $table = 'rendez_vous';
    
    public function __construct() {
        $this->db = Database::getInstance()->getConnection();
    }
    
    // Créer un rendez-vous
    public function create($data) {
        try {
            // Normaliser l'heure (ajouter les secondes si absentes)
            if (strlen($data['heure_rdv']) == 5) {
                $data['heure_rdv'] .= ':00';
            }
            
            $sql = "INSERT INTO {$this->table} 
                    (id_patient, id_medecin, date_rdv, heure_rdv, duree_minutes, motif, statut, notes) 
                    VALUES 
                    (:id_patient, :id_medecin, :date_rdv, :heure_rdv, :duree_minutes, :motif, :statut, :notes)";
            
            $stmt = $this->db->prepare($sql);
            $stmt->execute([
                ':id_patient' => (int)$data['id_patient'],
                ':id_medecin' => (int)$data['id_medecin'],
                ':date_rdv' => $data['date_rdv'],
                ':heure_rdv' => $data['heure_rdv'],
                ':duree_minutes' => isset($data['duree_minutes']) ? (int)$data['duree_minutes'] : 30,
                ':motif' => $data['motif'],
                ':statut' => isset($data['statut']) ? $data['statut'] : 'planifie',
                ':notes' => isset($data['notes']) ? $data['notes'] : null
            ]);
            
            return [
                'success' => true,
                'id' => $this->db->lastInsertId(),
                'message' => 'Rendez-vous créé avec succès'
            ];
        } catch(PDOException $e) {
            error_log("Erreur création rendez-vous: " . $e->getMessage());
            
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
            }
            
            return [
                'success' => false,
                'message' => 'Erreur lors de la création du rendez-vous',
                'error' => $e->getMessage()
            ];
        }
    }
    
    // Lire tous les rendez-vous
    public function readAll($filters = []) {
        try {
            $sql = "SELECT r.*, 
                    CONCAT(p.nom, ' ', p.prenom) as patient_nom,
                    CONCAT(m.nom, ' ', m.prenom) as medecin_nom,
                    s.libelle as specialite
                    FROM {$this->table} r
                    LEFT JOIN patients p ON r.id_patient = p.id_patient
                    LEFT JOIN medecins m ON r.id_medecin = m.id_medecin
                    LEFT JOIN specialites s ON m.id_specialite = s.id_specialite
                    WHERE 1=1";
            
            $params = [];
            
            if (!empty($filters['date_debut'])) {
                $sql .= " AND r.date_rdv >= :date_debut";
                $params[':date_debut'] = $filters['date_debut'];
            }
            
            if (!empty($filters['date_fin'])) {
                $sql .= " AND r.date_rdv <= :date_fin";
                $params[':date_fin'] = $filters['date_fin'];
            }
            
            if (!empty($filters['id_patient'])) {
                $sql .= " AND r.id_patient = :id_patient";
                $params[':id_patient'] = $filters['id_patient'];
            }
            
            if (!empty($filters['id_medecin'])) {
                $sql .= " AND r.id_medecin = :id_medecin";
                $params[':id_medecin'] = $filters['id_medecin'];
            }
            
            if (!empty($filters['statut'])) {
                $sql .= " AND r.statut = :statut";
                $params[':statut'] = $filters['statut'];
            }
            
            $sql .= " ORDER BY r.date_rdv DESC, r.heure_rdv DESC";
            
            $stmt = $this->db->prepare($sql);
            $stmt->execute($params);
            
            return [
                'success' => true,
                'data' => $stmt->fetchAll()
            ];
        } catch(PDOException $e) {
            error_log("Erreur lecture rendez-vous: " . $e->getMessage());
            return [
                'success' => false,
                'message' => 'Erreur lors de la récupération des rendez-vous'
            ];
        }
    }
    
    // Lire un rendez-vous par ID
    public function readOne($id) {
        try {
            $sql = "SELECT r.*, 
                    CONCAT(p.nom, ' ', p.prenom) as patient_nom,
                    p.telephone as patient_telephone,
                    CONCAT(m.nom, ' ', m.prenom) as medecin_nom,
                    s.libelle as specialite
                    FROM {$this->table} r
                    LEFT JOIN patients p ON r.id_patient = p.id_patient
                    LEFT JOIN medecins m ON r.id_medecin = m.id_medecin
                    LEFT JOIN specialites s ON m.id_specialite = s.id_specialite
                    WHERE r.id_rdv = :id";
            $stmt = $this->db->prepare($sql);
            $stmt->execute([':id' => $id]);
            $rdv = $stmt->fetch();
            
            if ($rdv) {
                return [
                    'success' => true,
                    'data' => $rdv
                ];
            } else {
                return [
                    'success' => false,
                    'message' => 'Rendez-vous non trouvé'
                ];
            }
        } catch(PDOException $e) {
            error_log("Erreur lecture rendez-vous: " . $e->getMessage());
            return [
                'success' => false,
                'message' => 'Erreur lors de la récupération du rendez-vous'
            ];
        }
    }
    
    // Mettre à jour un rendez-vous
    public function update($id, $data) {
        try {
            // Normaliser l'heure si nécessaire
            if (isset($data['heure_rdv']) && strlen($data['heure_rdv']) == 5) {
                $data['heure_rdv'] .= ':00';
            }
            
            $sql = "UPDATE {$this->table} SET 
                    id_patient = :id_patient,
                    id_medecin = :id_medecin,
                    date_rdv = :date_rdv,
                    heure_rdv = :heure_rdv,
                    duree_minutes = :duree_minutes,
                    motif = :motif,
                    statut = :statut,
                    notes = :notes
                    WHERE id_rdv = :id";
            
            $stmt = $this->db->prepare($sql);
            $result = $stmt->execute([
                ':id' => $id,
                ':id_patient' => (int)$data['id_patient'],
                ':id_medecin' => (int)$data['id_medecin'],
                ':date_rdv' => $data['date_rdv'],
                ':heure_rdv' => $data['heure_rdv'],
                ':duree_minutes' => isset($data['duree_minutes']) ? (int)$data['duree_minutes'] : 30,
                ':motif' => $data['motif'],
                ':statut' => $data['statut'],
                ':notes' => isset($data['notes']) && !empty($data['notes']) ? $data['notes'] : null
            ]);
            
            if ($result && $stmt->rowCount() > 0) {
                return [
                    'success' => true,
                    'message' => 'Rendez-vous mis à jour avec succès'
                ];
            } else if ($result) {
                return [
                    'success' => true,
                    'message' => 'Aucune modification effectuée (données identiques)'
                ];
            } else {
                return [
                    'success' => false,
                    'message' => 'Échec de la mise à jour'
                ];
            }
        } catch(PDOException $e) {
            error_log("Erreur mise à jour rendez-vous: " . $e->getMessage());
            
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
            }
            
            return [
                'success' => false,
                'message' => 'Erreur lors de la mise à jour du rendez-vous',
                'error' => $e->getMessage()
            ];
        }
    }
    
    // Supprimer un rendez-vous
    public function delete($id) {
        try {
            $sql = "DELETE FROM {$this->table} WHERE id_rdv = :id";
            $stmt = $this->db->prepare($sql);
            $stmt->execute([':id' => $id]);
            
            return [
                'success' => true,
                'message' => 'Rendez-vous supprimé avec succès'
            ];
        } catch(PDOException $e) {
            error_log("Erreur suppression rendez-vous: " . $e->getMessage());
            return [
                'success' => false,
                'message' => 'Erreur lors de la suppression du rendez-vous'
            ];
        }
    }
    
    // Vérifier la disponibilité
    public function checkDisponibilite($id_medecin, $date, $heure, $duree = 30, $exclude_id = null) {
        try {
            $sql = "SELECT COUNT(*) as count FROM {$this->table} 
                    WHERE id_medecin = :id_medecin 
                    AND date_rdv = :date
                    AND statut NOT IN ('annule', 'absent')
                    AND (
                        (heure_rdv <= :heure AND ADDTIME(heure_rdv, SEC_TO_TIME(duree_minutes * 60)) > :heure)
                        OR (heure_rdv < ADDTIME(:heure, SEC_TO_TIME(:duree * 60)) AND heure_rdv >= :heure)
                    )";
            
            if ($exclude_id) {
                $sql .= " AND id_rdv != :exclude_id";
            }
            
            $stmt = $this->db->prepare($sql);
            $params = [
                ':id_medecin' => $id_medecin,
                ':date' => $date,
                ':heure' => $heure,
                ':duree' => $duree
            ];
            
            if ($exclude_id) {
                $params[':exclude_id'] = $exclude_id;
            }
            
            $stmt->execute($params);
            $result = $stmt->fetch();
            
            return [
                'success' => true,
                'disponible' => $result['count'] == 0
            ];
        } catch(PDOException $e) {
            error_log("Erreur vérification disponibilité: " . $e->getMessage());
            return [
                'success' => false,
                'message' => 'Erreur lors de la vérification de disponibilité'
            ];
        }
    }
    
    // Obtenir les rendez-vous du jour
    public function getRendezVousDuJour() {
        try {
            $sql = "SELECT r.*, 
                    CONCAT(p.nom, ' ', p.prenom) as patient_nom,
                    p.telephone as patient_telephone,
                    CONCAT(m.nom, ' ', m.prenom) as medecin_nom,
                    s.libelle as specialite
                    FROM {$this->table} r
                    LEFT JOIN patients p ON r.id_patient = p.id_patient
                    LEFT JOIN medecins m ON r.id_medecin = m.id_medecin
                    LEFT JOIN specialites s ON m.id_specialite = s.id_specialite
                    WHERE r.date_rdv = CURDATE()
                    AND r.statut NOT IN ('annule', 'realise')
                    ORDER BY r.heure_rdv";
            
            $stmt = $this->db->query($sql);
            
            return [
                'success' => true,
                'data' => $stmt->fetchAll()
            ];
        } catch(PDOException $e) {
            error_log("Erreur lecture rendez-vous du jour: " . $e->getMessage());
            return [
                'success' => false,
                'message' => 'Erreur lors de la récupération des rendez-vous du jour'
            ];
        }
    }
}
?>
<?php
/**
 * Modèle Medecin - Gestion des médecins
 * 
 * Ce modèle gère toutes les opérations CRUD pour les médecins
 * avec des méthodes sécurisées utilisant PDO
 */

require_once __DIR__ . '/../config.php';

class Medecin {
    private $db;
    private $table = 'medecins';
    
    /**
     * Constructeur - Initialise la connexion à la base de données
     */
    public function __construct() {
        $this->db = Database::getInstance()->getConnection();
    }
    
    /**
     * Créer un nouveau médecin
     * 
     * @param array $data Données du médecin
     * @return array Résultat de l'opération
     */
    public function create($data) {
        try {
            $sql = "INSERT INTO {$this->table} 
                    (nom, prenom, id_specialite, telephone, email, date_embauche, actif) 
                    VALUES 
                    (:nom, :prenom, :id_specialite, :telephone, :email, :date_embauche, :actif)";
            
            $stmt = $this->db->prepare($sql);
            
            // Exécution avec gestion des valeurs nulles
            $stmt->execute([
                ':nom' => sanitizeInput($data['nom']),
                ':prenom' => sanitizeInput($data['prenom']),
                ':id_specialite' => (int)$data['id_specialite'],
                ':telephone' => !empty($data['telephone']) ? sanitizeInput($data['telephone']) : null,
                ':email' => !empty($data['email']) ? sanitizeInput($data['email']) : null,
                ':date_embauche' => !empty($data['date_embauche']) ? $data['date_embauche'] : date('Y-m-d'),
                ':actif' => isset($data['actif']) ? (int)$data['actif'] : 1
            ]);
            
            return [
                'success' => true,
                'id' => $this->db->lastInsertId(),
                'message' => 'Médecin créé avec succès'
            ];
            
        } catch(PDOException $e) {
            error_log("Erreur création médecin: " . $e->getMessage());
            
            // Gestion des erreurs de contrainte unique
            if ($e->getCode() == 23000) {
                if (strpos($e->getMessage(), 'email') !== false) {
                    return [
                        'success' => false,
                        'message' => 'Cet email est déjà utilisé'
                    ];
                }
                return [
                    'success' => false,
                    'message' => 'Contrainte d\'unicité violée'
                ];
            }
            
            return [
                'success' => false,
                'message' => 'Erreur lors de la création du médecin'
            ];
        }
    }
    
    /**
     * Lire tous les médecins avec recherche et filtrage
     * 
     * @param string $search Terme de recherche (optionnel)
     * @param int $actif Filtrer par statut actif (optionnel: null, 0, 1)
     * @return array Résultat de l'opération
     */
    public function readAll($search = '', $actif = null) {
        try {
            $sql = "SELECT 
                        m.id_medecin,
                        m.nom,
                        m.prenom,
                        m.id_specialite,
                        m.telephone,
                        m.email,
                        m.date_embauche,
                        m.actif,
                        s.libelle as specialite,
                        s.description as specialite_description,
                        DATE_FORMAT(m.date_creation, '%d/%m/%Y %H:%i') as date_creation_format,
                        m.date_creation
                    FROM {$this->table} m
                    LEFT JOIN specialites s ON m.id_specialite = s.id_specialite
                    WHERE 1=1";
            
            // Ajout de la recherche si spécifiée
            if (!empty($search)) {
                $sql .= " AND (m.nom LIKE :search 
                          OR m.prenom LIKE :search 
                          OR s.libelle LIKE :search
                          OR m.email LIKE :search
                          OR m.telephone LIKE :search)";
            }
            
            // Ajout du filtre actif si spécifié
            if ($actif !== null) {
                $sql .= " AND m.actif = :actif";
            }
            
            $sql .= " ORDER BY m.nom, m.prenom";
            
            $stmt = $this->db->prepare($sql);
            
            // Binding des paramètres
            if (!empty($search)) {
                $stmt->bindValue(':search', "%{$search}%", PDO::PARAM_STR);
            }
            
            if ($actif !== null) {
                $stmt->bindValue(':actif', (int)$actif, PDO::PARAM_INT);
            }
            
            $stmt->execute();
            
            return [
                'success' => true,
                'data' => $stmt->fetchAll(),
                'count' => $stmt->rowCount()
            ];
            
        } catch(PDOException $e) {
            error_log("Erreur lecture médecins: " . $e->getMessage());
            return [
                'success' => false,
                'message' => 'Erreur lors de la récupération des médecins'
            ];
        }
    }
    
    /**
     * Lire un médecin spécifique par son ID
     * 
     * @param int $id ID du médecin
     * @return array Résultat de l'opération
     */
    public function readOne($id) {
        try {
            $sql = "SELECT 
                        m.id_medecin,
                        m.nom,
                        m.prenom,
                        m.id_specialite,
                        m.telephone,
                        m.email,
                        m.date_embauche,
                        m.actif,
                        s.libelle as specialite,
                        s.description as specialite_description,
                        DATE_FORMAT(m.date_creation, '%d/%m/%Y %H:%i') as date_creation_format,
                        m.date_creation
                    FROM {$this->table} m
                    LEFT JOIN specialites s ON m.id_specialite = s.id_specialite
                    WHERE m.id_medecin = :id";
            
            $stmt = $this->db->prepare($sql);
            $stmt->execute([':id' => $id]);
            $medecin = $stmt->fetch();
            
            if ($medecin) {
                return [
                    'success' => true,
                    'data' => $medecin
                ];
            } else {
                return [
                    'success' => false,
                    'message' => 'Médecin non trouvé'
                ];
            }
            
        } catch(PDOException $e) {
            error_log("Erreur lecture médecin: " . $e->getMessage());
            return [
                'success' => false,
                'message' => 'Erreur lors de la récupération du médecin'
            ];
        }
    }
    
    /**
     * Mettre à jour un médecin
     * 
     * @param int $id ID du médecin
     * @param array $data Nouvelles données
     * @return array Résultat de l'opération
     */
    public function update($id, $data) {
        try {
            $sql = "UPDATE {$this->table} SET 
                    nom = :nom,
                    prenom = :prenom,
                    id_specialite = :id_specialite,
                    telephone = :telephone,
                    email = :email,
                    date_embauche = :date_embauche,
                    actif = :actif
                    WHERE id_medecin = :id";
            
            $stmt = $this->db->prepare($sql);
            
            $result = $stmt->execute([
                ':id' => $id,
                ':nom' => sanitizeInput($data['nom']),
                ':prenom' => sanitizeInput($data['prenom']),
                ':id_specialite' => (int)$data['id_specialite'],
                ':telephone' => !empty($data['telephone']) ? sanitizeInput($data['telephone']) : null,
                ':email' => !empty($data['email']) ? sanitizeInput($data['email']) : null,
                ':date_embauche' => $data['date_embauche'],
                ':actif' => isset($data['actif']) ? (int)$data['actif'] : 1
            ]);
            
            if ($result) {
                return [
                    'success' => true,
                    'message' => 'Médecin mis à jour avec succès'
                ];
            } else {
                return [
                    'success' => false,
                    'message' => 'Aucune modification effectuée'
                ];
            }
            
        } catch(PDOException $e) {
            error_log("Erreur mise à jour médecin: " . $e->getMessage());
            
            // Gestion des erreurs de contrainte unique
            if ($e->getCode() == 23000) {
                if (strpos($e->getMessage(), 'email') !== false) {
                    return [
                        'success' => false,
                        'message' => 'Cet email est déjà utilisé'
                    ];
                }
                return [
                    'success' => false,
                    'message' => 'Contrainte d\'unicité violée'
                ];
            }
            
            return [
                'success' => false,
                'message' => 'Erreur lors de la mise à jour du médecin'
            ];
        }
    }
    
    /**
     * Supprimer un médecin
     * 
     * @param int $id ID du médecin
     * @return array Résultat de l'opération
     */
    public function delete($id) {
        try {
            $sql = "DELETE FROM {$this->table} WHERE id_medecin = :id";
            $stmt = $this->db->prepare($sql);
            $result = $stmt->execute([':id' => $id]);
            
            if ($result && $stmt->rowCount() > 0) {
                return [
                    'success' => true,
                    'message' => 'Médecin supprimé avec succès'
                ];
            } else {
                return [
                    'success' => false,
                    'message' => 'Médecin non trouvé ou déjà supprimé'
                ];
            }
            
        } catch(PDOException $e) {
            error_log("Erreur suppression médecin: " . $e->getMessage());
            
            // Gestion des contraintes de clés étrangères
            if ($e->getCode() == 23000) {
                return [
                    'success' => false,
                    'message' => 'Impossible de supprimer ce médecin car il a des rendez-vous ou consultations associés. Vous pouvez le désactiver à la place.'
                ];
            }
            
            return [
                'success' => false,
                'message' => 'Erreur lors de la suppression du médecin'
            ];
        }
    }
    
    /**
     * Obtenir toutes les spécialités médicales
     * 
     * @return array Résultat de l'opération
     */
    public function getSpecialites() {
        try {
            $sql = "SELECT 
                        id_specialite,
                        libelle,
                        description,
                        DATE_FORMAT(date_creation, '%d/%m/%Y') as date_creation_format
                    FROM specialites 
                    ORDER BY libelle";
            
            $stmt = $this->db->query($sql);
            
            return [
                'success' => true,
                'data' => $stmt->fetchAll()
            ];
            
        } catch(PDOException $e) {
            error_log("Erreur lecture spécialités: " . $e->getMessage());
            return [
                'success' => false,
                'message' => 'Erreur lors de la récupération des spécialités'
            ];
        }
    }
    
    /**
     * Obtenir les médecins par spécialité
     * 
     * @param int $id_specialite ID de la spécialité
     * @param bool $actif_seulement Filtrer seulement les médecins actifs
     * @return array Résultat de l'opération
     */
    public function getBySpecialite($id_specialite, $actif_seulement = true) {
        try {
            $sql = "SELECT 
                        m.id_medecin,
                        m.nom,
                        m.prenom,
                        m.telephone,
                        m.email,
                        m.actif,
                        s.libelle as specialite
                    FROM {$this->table} m
                    LEFT JOIN specialites s ON m.id_specialite = s.id_specialite
                    WHERE m.id_specialite = :id_specialite";
            
            if ($actif_seulement) {
                $sql .= " AND m.actif = 1";
            }
            
            $sql .= " ORDER BY m.nom, m.prenom";
            
            $stmt = $this->db->prepare($sql);
            $stmt->execute([':id_specialite' => $id_specialite]);
            
            return [
                'success' => true,
                'data' => $stmt->fetchAll()
            ];
            
        } catch(PDOException $e) {
            error_log("Erreur lecture médecins par spécialité: " . $e->getMessage());
            return [
                'success' => false,
                'message' => 'Erreur lors de la récupération des médecins'
            ];
        }
    }
    
    /**
     * Compter le nombre de médecins
     * 
     * @param int $actif Filtrer par statut actif (optionnel)
     * @return array Résultat de l'opération
     */
    public function count($actif = null) {
        try {
            $sql = "SELECT COUNT(*) as total FROM {$this->table}";
            
            if ($actif !== null) {
                $sql .= " WHERE actif = :actif";
            }
            
            $stmt = $this->db->prepare($sql);
            
            if ($actif !== null) {
                $stmt->bindValue(':actif', (int)$actif, PDO::PARAM_INT);
            }
            
            $stmt->execute();
            $result = $stmt->fetch();
            
            return [
                'success' => true,
                'data' => (int)$result['total']
            ];
            
        } catch(PDOException $e) {
            error_log("Erreur comptage médecins: " . $e->getMessage());
            return [
                'success' => false,
                'message' => 'Erreur lors du comptage des médecins'
            ];
        }
    }
    
    /**
     * Désactiver un médecin (au lieu de le supprimer)
     * 
     * @param int $id ID du médecin
     * @return array Résultat de l'opération
     */
    public function desactiver($id) {
        try {
            $sql = "UPDATE {$this->table} SET actif = 0 WHERE id_medecin = :id";
            $stmt = $this->db->prepare($sql);
            $result = $stmt->execute([':id' => $id]);
            
            if ($result && $stmt->rowCount() > 0) {
                return [
                    'success' => true,
                    'message' => 'Médecin désactivé avec succès'
                ];
            } else {
                return [
                    'success' => false,
                    'message' => 'Médecin non trouvé'
                ];
            }
            
        } catch(PDOException $e) {
            error_log("Erreur désactivation médecin: " . $e->getMessage());
            return [
                'success' => false,
                'message' => 'Erreur lors de la désactivation du médecin'
            ];
        }
    }
    
    /**
     * Activer un médecin
     * 
     * @param int $id ID du médecin
     * @return array Résultat de l'opération
     */
    public function activer($id) {
        try {
            $sql = "UPDATE {$this->table} SET actif = 1 WHERE id_medecin = :id";
            $stmt = $this->db->prepare($sql);
            $result = $stmt->execute([':id' => $id]);
            
            if ($result && $stmt->rowCount() > 0) {
                return [
                    'success' => true,
                    'message' => 'Médecin activé avec succès'
                ];
            } else {
                return [
                    'success' => false,
                    'message' => 'Médecin non trouvé'
                ];
            }
            
        } catch(PDOException $e) {
            error_log("Erreur activation médecin: " . $e->getMessage());
            return [
                'success' => false,
                'message' => 'Erreur lors de l\'activation du médecin'
            ];
        }
    }
}
?>
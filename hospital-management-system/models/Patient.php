<?php
/**
 * Modèle Patient - Gestion des patients
 * 
 * Ce modèle gère toutes les opérations CRUD pour les patients
 * avec des méthodes sécurisées utilisant PDO
 */

require_once __DIR__ . '/../config.php';

class Patient {
    private $db;
    private $table = 'patients';
    
    /**
     * Constructeur - Initialise la connexion à la base de données
     */
    public function __construct() {
        $this->db = Database::getInstance()->getConnection();
    }
    
    /**
     * Créer un nouveau patient
     * 
     * @param array $data Données du patient
     * @return array Résultat de l'opération
     */
    public function create($data) {
        try {
            $sql = "INSERT INTO {$this->table} 
                    (nom, prenom, date_naissance, sexe, numero_secu, telephone, email, 
                     adresse, ville, code_postal, groupe_sanguin, allergies) 
                    VALUES 
                    (:nom, :prenom, :date_naissance, :sexe, :numero_secu, :telephone, :email, 
                     :adresse, :ville, :code_postal, :groupe_sanguin, :allergies)";
            
            $stmt = $this->db->prepare($sql);
            
            // Exécution avec gestion des valeurs nulles
            $stmt->execute([
                ':nom' => sanitizeInput($data['nom']),
                ':prenom' => sanitizeInput($data['prenom']),
                ':date_naissance' => $data['date_naissance'],
                ':sexe' => $data['sexe'],
                ':numero_secu' => !empty($data['numero_secu']) ? sanitizeInput($data['numero_secu']) : null,
                ':telephone' => !empty($data['telephone']) ? sanitizeInput($data['telephone']) : null,
                ':email' => !empty($data['email']) ? sanitizeInput($data['email']) : null,
                ':adresse' => !empty($data['adresse']) ? sanitizeInput($data['adresse']) : null,
                ':ville' => !empty($data['ville']) ? sanitizeInput($data['ville']) : null,
                ':code_postal' => !empty($data['code_postal']) ? sanitizeInput($data['code_postal']) : null,
                ':groupe_sanguin' => !empty($data['groupe_sanguin']) ? $data['groupe_sanguin'] : null,
                ':allergies' => !empty($data['allergies']) ? sanitizeInput($data['allergies']) : null
            ]);
            
            return [
                'success' => true,
                'id' => $this->db->lastInsertId(),
                'message' => 'Patient créé avec succès'
            ];
            
        } catch(PDOException $e) {
            error_log("Erreur création patient: " . $e->getMessage());
            
            // Gestion des erreurs de contrainte unique
            if ($e->getCode() == 23000) {
                return [
                    'success' => false,
                    'message' => 'Ce numéro de sécurité sociale est déjà utilisé'
                ];
            }
            
            return [
                'success' => false,
                'message' => 'Erreur lors de la création du patient'
            ];
        }
    }
    
    /**
     * Lire tous les patients avec recherche et pagination
     * 
     * @param string $search Terme de recherche (optionnel)
     * @param int $limit Nombre maximum de résultats
     * @param int $offset Décalage pour la pagination
     * @return array Résultat de l'opération
     */
    public function readAll($search = '', $limit = 100, $offset = 0) {
        try {
            $sql = "SELECT 
                        id_patient,
                        nom,
                        prenom,
                        date_naissance,
                        sexe,
                        numero_secu,
                        telephone,
                        email,
                        adresse,
                        ville,
                        code_postal,
                        groupe_sanguin,
                        allergies,
                        DATE_FORMAT(date_inscription, '%d/%m/%Y %H:%i') as date_inscription_format,
                        date_inscription
                    FROM {$this->table}";
            
            // Ajout de la recherche si spécifiée
            if (!empty($search)) {
                $sql .= " WHERE nom LIKE :search 
                          OR prenom LIKE :search 
                          OR numero_secu LIKE :search
                          OR email LIKE :search
                          OR telephone LIKE :search";
            }
            
            $sql .= " ORDER BY nom, prenom LIMIT :limit OFFSET :offset";
            
            $stmt = $this->db->prepare($sql);
            
            // Binding des paramètres
            if (!empty($search)) {
                $stmt->bindValue(':search', "%{$search}%", PDO::PARAM_STR);
            }
            
            $stmt->bindValue(':limit', (int)$limit, PDO::PARAM_INT);
            $stmt->bindValue(':offset', (int)$offset, PDO::PARAM_INT);
            
            $stmt->execute();
            
            return [
                'success' => true,
                'data' => $stmt->fetchAll(),
                'count' => $stmt->rowCount()
            ];
            
        } catch(PDOException $e) {
            error_log("Erreur lecture patients: " . $e->getMessage());
            return [
                'success' => false,
                'message' => 'Erreur lors de la récupération des patients'
            ];
        }
    }
    
    /**
     * Lire un patient spécifique par son ID
     * 
     * @param int $id ID du patient
     * @return array Résultat de l'opération
     */
    public function readOne($id) {
        try {
            $sql = "SELECT 
                        id_patient,
                        nom,
                        prenom,
                        date_naissance,
                        sexe,
                        numero_secu,
                        telephone,
                        email,
                        adresse,
                        ville,
                        code_postal,
                        groupe_sanguin,
                        allergies,
                        DATE_FORMAT(date_inscription, '%d/%m/%Y %H:%i') as date_inscription_format,
                        date_inscription
                    FROM {$this->table} 
                    WHERE id_patient = :id";
            
            $stmt = $this->db->prepare($sql);
            $stmt->execute([':id' => $id]);
            $patient = $stmt->fetch();
            
            if ($patient) {
                return [
                    'success' => true,
                    'data' => $patient
                ];
            } else {
                return [
                    'success' => false,
                    'message' => 'Patient non trouvé'
                ];
            }
            
        } catch(PDOException $e) {
            error_log("Erreur lecture patient: " . $e->getMessage());
            return [
                'success' => false,
                'message' => 'Erreur lors de la récupération du patient'
            ];
        }
    }
    
    /**
     * Mettre à jour un patient
     * 
     * @param int $id ID du patient
     * @param array $data Nouvelles données
     * @return array Résultat de l'opération
     */
    public function update($id, $data) {
        try {
            $sql = "UPDATE {$this->table} SET 
                    nom = :nom,
                    prenom = :prenom,
                    date_naissance = :date_naissance,
                    sexe = :sexe,
                    numero_secu = :numero_secu,
                    telephone = :telephone,
                    email = :email,
                    adresse = :adresse,
                    ville = :ville,
                    code_postal = :code_postal,
                    groupe_sanguin = :groupe_sanguin,
                    allergies = :allergies
                    WHERE id_patient = :id";
            
            $stmt = $this->db->prepare($sql);
            
            $result = $stmt->execute([
                ':id' => $id,
                ':nom' => sanitizeInput($data['nom']),
                ':prenom' => sanitizeInput($data['prenom']),
                ':date_naissance' => $data['date_naissance'],
                ':sexe' => $data['sexe'],
                ':numero_secu' => !empty($data['numero_secu']) ? sanitizeInput($data['numero_secu']) : null,
                ':telephone' => !empty($data['telephone']) ? sanitizeInput($data['telephone']) : null,
                ':email' => !empty($data['email']) ? sanitizeInput($data['email']) : null,
                ':adresse' => !empty($data['adresse']) ? sanitizeInput($data['adresse']) : null,
                ':ville' => !empty($data['ville']) ? sanitizeInput($data['ville']) : null,
                ':code_postal' => !empty($data['code_postal']) ? sanitizeInput($data['code_postal']) : null,
                ':groupe_sanguin' => !empty($data['groupe_sanguin']) ? $data['groupe_sanguin'] : null,
                ':allergies' => !empty($data['allergies']) ? sanitizeInput($data['allergies']) : null
            ]);
            
            if ($result) {
                return [
                    'success' => true,
                    'message' => 'Patient mis à jour avec succès'
                ];
            } else {
                return [
                    'success' => false,
                    'message' => 'Aucune modification effectuée'
                ];
            }
            
        } catch(PDOException $e) {
            error_log("Erreur mise à jour patient: " . $e->getMessage());
            
            // Gestion des erreurs de contrainte unique
            if ($e->getCode() == 23000) {
                return [
                    'success' => false,
                    'message' => 'Ce numéro de sécurité sociale est déjà utilisé'
                ];
            }
            
            return [
                'success' => false,
                'message' => 'Erreur lors de la mise à jour du patient'
            ];
        }
    }
    
    /**
     * Supprimer un patient
     * 
     * @param int $id ID du patient
     * @return array Résultat de l'opération
     */
    public function delete($id) {
        try {
            $sql = "DELETE FROM {$this->table} WHERE id_patient = :id";
            $stmt = $this->db->prepare($sql);
            $result = $stmt->execute([':id' => $id]);
            
            if ($result && $stmt->rowCount() > 0) {
                return [
                    'success' => true,
                    'message' => 'Patient supprimé avec succès'
                ];
            } else {
                return [
                    'success' => false,
                    'message' => 'Patient non trouvé ou déjà supprimé'
                ];
            }
            
        } catch(PDOException $e) {
            error_log("Erreur suppression patient: " . $e->getMessage());
            
            // Gestion des contraintes de clés étrangères
            if ($e->getCode() == 23000) {
                return [
                    'success' => false,
                    'message' => 'Impossible de supprimer ce patient car il a des rendez-vous ou consultations associés'
                ];
            }
            
            return [
                'success' => false,
                'message' => 'Erreur lors de la suppression du patient'
            ];
        }
    }
    
    /**
     * Compter le nombre de patients
     * 
     * @param string $search Terme de recherche (optionnel)
     * @return array Résultat de l'opération
     */
    public function count($search = '') {
        try {
            $sql = "SELECT COUNT(*) as total FROM {$this->table}";
            
            if (!empty($search)) {
                $sql .= " WHERE nom LIKE :search 
                          OR prenom LIKE :search 
                          OR numero_secu LIKE :search
                          OR email LIKE :search
                          OR telephone LIKE :search";
            }
            
            $stmt = $this->db->prepare($sql);
            
            if (!empty($search)) {
                $stmt->bindValue(':search', "%{$search}%", PDO::PARAM_STR);
            }
            
            $stmt->execute();
            $result = $stmt->fetch();
            
            return [
                'success' => true,
                'data' => (int)$result['total']
            ];
            
        } catch(PDOException $e) {
            error_log("Erreur comptage patients: " . $e->getMessage());
            return [
                'success' => false,
                'message' => 'Erreur lors du comptage des patients'
            ];
        }
    }
    
    /**
     * Vérifier si un numéro de sécurité sociale existe déjà
     * 
     * @param string $numero_secu Numéro de sécurité sociale
     * @param int $exclude_id ID à exclure de la vérification (pour les mises à jour)
     * @return bool True si le numéro existe déjà
     */
    public function numeroSecuExists($numero_secu, $exclude_id = null) {
        try {
            $sql = "SELECT COUNT(*) as count FROM {$this->table} 
                    WHERE numero_secu = :numero_secu";
            
            if ($exclude_id) {
                $sql .= " AND id_patient != :exclude_id";
            }
            
            $stmt = $this->db->prepare($sql);
            $stmt->bindValue(':numero_secu', $numero_secu, PDO::PARAM_STR);
            
            if ($exclude_id) {
                $stmt->bindValue(':exclude_id', $exclude_id, PDO::PARAM_INT);
            }
            
            $stmt->execute();
            $result = $stmt->fetch();
            
            return $result['count'] > 0;
            
        } catch(PDOException $e) {
            error_log("Erreur vérification numéro sécu: " . $e->getMessage());
            return false;
        }
    }
}
?>
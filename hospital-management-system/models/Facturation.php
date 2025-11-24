<?php
/**
 * Modèle Facturation - Adapté à la structure de base existante
 * 
 * Compatible avec les tables:
 * - tarifs (id_tarif, libelle, type, prix_unitaire, description)
 * - assurances (id_assurance, nom, contact, telephone, email, taux_remboursement)
 * - factures (id_facture, id_patient, id_utilisateur, date_emission, total_ht, total_ttc, statut)
 * - ligne_facture (id_ligne, id_facture, description, quantite, prix_unitaire, type_ligne)
 * - paiements (id_paiement, id_facture, date_paiement, montant, methode, reference)
 * - patient_assurance (id_patient, id_assurance, numero_contrat, date_debut, date_fin)
 */

require_once __DIR__ . '/../config.php';

class Facturation {
    private $db;
    
    public function __construct() {
        $this->db = Database::getInstance()->getConnection();
    }
    
    // ============================================
    // GESTION DES TARIFS
    // ============================================
    
    /**
     * Lister tous les tarifs
     */
    public function getTarifs($type = null) {
        try {
            $sql = "SELECT id_tarif, libelle, type as categorie, prix_unitaire, description,
                    70.00 as taux_remboursement, 0.00 as tva_applicable
                    FROM tarifs WHERE 1=1";
            $params = [];
            
            if ($type) {
                $sql .= " AND type = :type";
                $params[':type'] = $type;
            }
            
            $sql .= " ORDER BY type, libelle";
            
            $stmt = $this->db->prepare($sql);
            $stmt->execute($params);
            
            return ['success' => true, 'data' => $stmt->fetchAll()];
            
        } catch (PDOException $e) {
            error_log("Erreur liste tarifs: " . $e->getMessage());
            return ['success' => false, 'message' => 'Erreur: ' . $e->getMessage()];
        }
    }
    
    /**
     * Créer ou mettre à jour un tarif
     */
    public function saveTarif($data) {
        try {
            // Mapper categorie vers type
            $type = $data['type'] ?? $data['categorie'] ?? 'autre';
            
            if (!empty($data['id_tarif'])) {
                // Mise à jour
                $sql = "UPDATE tarifs SET 
                        libelle = :libelle, 
                        type = :type,
                        prix_unitaire = :prix, 
                        description = :description
                        WHERE id_tarif = :id";
                
                $stmt = $this->db->prepare($sql);
                $stmt->execute([
                    ':id' => (int)$data['id_tarif'],
                    ':libelle' => $data['libelle'],
                    ':type' => $type,
                    ':prix' => (float)$data['prix_unitaire'],
                    ':description' => $data['description'] ?? ''
                ]);
                
                return ['success' => true, 'message' => 'Tarif mis à jour'];
            } else {
                // Création
                $sql = "INSERT INTO tarifs (libelle, type, prix_unitaire, description) 
                        VALUES (:libelle, :type, :prix, :description)";
                
                $stmt = $this->db->prepare($sql);
                $stmt->execute([
                    ':libelle' => $data['libelle'],
                    ':type' => $type,
                    ':prix' => (float)$data['prix_unitaire'],
                    ':description' => $data['description'] ?? ''
                ]);
                
                return ['success' => true, 'id' => $this->db->lastInsertId(), 'message' => 'Tarif créé avec succès'];
            }
            
        } catch (PDOException $e) {
            error_log("Erreur sauvegarde tarif: " . $e->getMessage());
            return ['success' => false, 'message' => 'Erreur: ' . $e->getMessage()];
        }
    }
    
    // ============================================
    // GESTION DES ASSURANCES
    // ============================================
    
    /**
     * Lister toutes les assurances
     */
    public function getAssurances() {
        try {
            $sql = "SELECT id_assurance, nom, contact, telephone, email, 
                    taux_remboursement as taux_couverture_base,
                    'mutuelle' as type_assurance
                    FROM assurances ORDER BY nom";
            $stmt = $this->db->query($sql);
            
            return ['success' => true, 'data' => $stmt->fetchAll()];
            
        } catch (PDOException $e) {
            error_log("Erreur liste assurances: " . $e->getMessage());
            return ['success' => false, 'message' => 'Erreur: ' . $e->getMessage()];
        }
    }
    
    /**
     * Assurances d'un patient
     */
    public function getAssurancesPatient($idPatient) {
        try {
            $sql = "SELECT pa.id_patient, pa.id_assurance, pa.numero_contrat as numero_adherent,
                    pa.date_debut, pa.date_fin,
                    a.nom, a.taux_remboursement as taux_couverture, a.telephone, a.email,
                    1 as est_principal
                    FROM patient_assurance pa
                    INNER JOIN assurances a ON pa.id_assurance = a.id_assurance
                    WHERE pa.id_patient = :id_patient
                    AND (pa.date_fin IS NULL OR pa.date_fin >= CURDATE())
                    ORDER BY a.nom";
            
            $stmt = $this->db->prepare($sql);
            $stmt->execute([':id_patient' => $idPatient]);
            
            return ['success' => true, 'data' => $stmt->fetchAll()];
            
        } catch (PDOException $e) {
            error_log("Erreur assurances patient: " . $e->getMessage());
            return ['success' => false, 'message' => 'Erreur: ' . $e->getMessage()];
        }
    }
    
    /**
     * Associer une assurance à un patient
     */
    public function associerAssurancePatient($data) {
        try {
            $sql = "INSERT INTO patient_assurance (id_patient, id_assurance, numero_contrat, date_debut, date_fin) 
                    VALUES (:id_patient, :id_assurance, :numero_contrat, :date_debut, :date_fin)
                    ON DUPLICATE KEY UPDATE 
                    numero_contrat = :numero_contrat2, date_debut = :date_debut2, date_fin = :date_fin2";
            
            $stmt = $this->db->prepare($sql);
            $stmt->execute([
                ':id_patient' => (int)$data['id_patient'],
                ':id_assurance' => (int)$data['id_assurance'],
                ':numero_contrat' => $data['numero_adherent'] ?? $data['numero_contrat'],
                ':date_debut' => $data['date_debut'],
                ':date_fin' => $data['date_fin'] ?? null,
                ':numero_contrat2' => $data['numero_adherent'] ?? $data['numero_contrat'],
                ':date_debut2' => $data['date_debut'],
                ':date_fin2' => $data['date_fin'] ?? null
            ]);
            
            return ['success' => true, 'message' => 'Assurance associée'];
            
        } catch (PDOException $e) {
            error_log("Erreur association assurance: " . $e->getMessage());
            return ['success' => false, 'message' => 'Erreur: ' . $e->getMessage()];
        }
    }
    
    // ============================================
    // GESTION DES FACTURES
    // ============================================
    
    /**
     * Créer une nouvelle facture
     */
    public function createFacture($data) {
        try {
            $this->db->beginTransaction();
            
            // Insérer la facture
            $sql = "INSERT INTO factures (id_patient, date_emission, total_ht, tva_rate, total_ttc, statut, notes) 
                    VALUES (:id_patient, :date_emission, :total_ht, :tva_rate, :total_ttc, :statut, :notes)";
            
            $stmt = $this->db->prepare($sql);
            $stmt->execute([
                ':id_patient' => (int)$data['id_patient'],
                ':date_emission' => $data['date_facture'] ?? date('Y-m-d H:i:s'),
                ':total_ht' => 0,
                ':tva_rate' => 0,
                ':total_ttc' => 0,
                ':statut' => 'brouillon',
                ':notes' => $data['notes'] ?? null
            ]);
            
            $idFacture = $this->db->lastInsertId();
            
            // Ajouter les lignes de facture si fournies
            if (!empty($data['lignes'])) {
                foreach ($data['lignes'] as $ligne) {
                    $this->addLigneFacture($idFacture, $ligne);
                }
            }
            
            // Recalculer les totaux
            $this->recalculerTotaux($idFacture);
            
            $this->db->commit();
            
            return [
                'success' => true,
                'id' => $idFacture,
                'numero' => 'FACT-' . str_pad($idFacture, 6, '0', STR_PAD_LEFT),
                'message' => 'Facture créée avec succès'
            ];
            
        } catch (PDOException $e) {
            $this->db->rollBack();
            error_log("Erreur création facture: " . $e->getMessage());
            return ['success' => false, 'message' => 'Erreur: ' . $e->getMessage()];
        }
    }
    
    /**
     * Ajouter une ligne à une facture
     */
    public function addLigneFacture($idFacture, $data) {
        try {
            $sql = "INSERT INTO ligne_facture (id_facture, description, quantite, prix_unitaire, type_ligne) 
                    VALUES (:id_facture, :description, :quantite, :prix_unitaire, :type_ligne)";
            
            $stmt = $this->db->prepare($sql);
            $stmt->execute([
                ':id_facture' => $idFacture,
                ':description' => $data['description'],
                ':quantite' => (int)($data['quantite'] ?? 1),
                ':prix_unitaire' => (float)$data['prix_unitaire'],
                ':type_ligne' => $data['categorie'] ?? $data['type_ligne'] ?? 'autre'
            ]);
            
            return $this->db->lastInsertId();
            
        } catch (PDOException $e) {
            error_log("Erreur ajout ligne facture: " . $e->getMessage());
            throw $e;
        }
    }
    
    /**
     * Recalculer les totaux d'une facture
     */
    public function recalculerTotaux($idFacture) {
        try {
            // Calculer le total depuis les lignes
            $sql = "SELECT COALESCE(SUM(quantite * prix_unitaire), 0) as total 
                    FROM ligne_facture 
                    WHERE id_facture = :id";
            
            $stmt = $this->db->prepare($sql);
            $stmt->execute([':id' => $idFacture]);
            $result = $stmt->fetch();
            
            $totalHt = (float)($result['total'] ?? 0);
            $totalTtc = $totalHt; // Pas de TVA sur les actes médicaux
            
            // Mettre à jour la facture
            $sql = "UPDATE factures SET total_ht = :total_ht, total_ttc = :total_ttc WHERE id_facture = :id";
            $stmt = $this->db->prepare($sql);
            $stmt->execute([
                ':total_ht' => $totalHt,
                ':total_ttc' => $totalTtc,
                ':id' => $idFacture
            ]);
            
            return true;
            
        } catch (PDOException $e) {
            error_log("Erreur recalcul totaux: " . $e->getMessage());
            return false;
        }
    }
    
    /**
     * Lire une facture avec ses détails
     */
    public function getFacture($id) {
        try {
            $sql = "SELECT f.*, 
                    CONCAT(p.nom, ' ', p.prenom) as patient_nom,
                    p.adresse as patient_adresse,
                    p.telephone as patient_telephone,
                    p.email as patient_email,
                    p.numero_secu as patient_numero_secu,
                    CONCAT('FACT-', LPAD(f.id_facture, 6, '0')) as numero_facture
                    FROM factures f
                    LEFT JOIN patients p ON f.id_patient = p.id_patient
                    WHERE f.id_facture = :id";
            
            $stmt = $this->db->prepare($sql);
            $stmt->execute([':id' => $id]);
            $facture = $stmt->fetch();
            
            if (!$facture) {
                return ['success' => false, 'message' => 'Facture non trouvée'];
            }
            
            // Récupérer les lignes
            $sql = "SELECT lf.*, lf.type_ligne as categorie,
                    (lf.quantite * lf.prix_unitaire) as montant_ttc
                    FROM ligne_facture lf 
                    WHERE lf.id_facture = :id ORDER BY lf.id_ligne";
            $stmt = $this->db->prepare($sql);
            $stmt->execute([':id' => $id]);
            $facture['lignes'] = $stmt->fetchAll();
            
            // Récupérer les paiements
            $sql = "SELECT *, methode as mode_paiement, reference as reference_paiement 
                    FROM paiements WHERE id_facture = :id ORDER BY date_paiement";
            $stmt = $this->db->prepare($sql);
            $stmt->execute([':id' => $id]);
            $facture['paiements'] = $stmt->fetchAll();
            
            // Calculer le solde restant
            $totalPaye = array_sum(array_column($facture['paiements'], 'montant'));
            $facture['montant_paye'] = $totalPaye;
            $facture['solde_restant'] = $facture['total_ttc'] - $totalPaye;
            
            // Adapter les noms des champs pour la compatibilité
            $facture['montant_total'] = $facture['total_ttc'];
            $facture['montant_patient'] = $facture['total_ttc'];
            $facture['sous_total'] = $facture['total_ht'];
            $facture['montant_tva'] = 0;
            $facture['montant_prise_en_charge'] = 0;
            $facture['date_facture'] = $facture['date_emission'];
            
            return ['success' => true, 'data' => $facture];
            
        } catch (PDOException $e) {
            error_log("Erreur lecture facture: " . $e->getMessage());
            return ['success' => false, 'message' => 'Erreur: ' . $e->getMessage()];
        }
    }
    
    /**
     * Lister toutes les factures avec filtres
     */
    public function getFactures($filters = []) {
        try {
            $sql = "SELECT f.*, 
                    CONCAT(p.nom, ' ', p.prenom) as patient_nom,
                    CONCAT('FACT-', LPAD(f.id_facture, 6, '0')) as numero_facture,
                    f.total_ttc as montant_total,
                    f.total_ttc as montant_patient,
                    f.date_emission as date_facture
                    FROM factures f
                    LEFT JOIN patients p ON f.id_patient = p.id_patient
                    WHERE 1=1";
            
            $params = [];
            
            if (!empty($filters['id_patient'])) {
                $sql .= " AND f.id_patient = :id_patient";
                $params[':id_patient'] = $filters['id_patient'];
            }
            
            if (!empty($filters['statut'])) {
                $sql .= " AND f.statut = :statut";
                $params[':statut'] = $filters['statut'];
            }
            
            if (!empty($filters['date_debut'])) {
                $sql .= " AND DATE(f.date_emission) >= :date_debut";
                $params[':date_debut'] = $filters['date_debut'];
            }
            
            if (!empty($filters['date_fin'])) {
                $sql .= " AND DATE(f.date_emission) <= :date_fin";
                $params[':date_fin'] = $filters['date_fin'];
            }
            
            $sql .= " ORDER BY f.date_emission DESC, f.id_facture DESC";
            
            $stmt = $this->db->prepare($sql);
            $stmt->execute($params);
            
            return ['success' => true, 'data' => $stmt->fetchAll()];
            
        } catch (PDOException $e) {
            error_log("Erreur liste factures: " . $e->getMessage());
            return ['success' => false, 'message' => 'Erreur: ' . $e->getMessage()];
        }
    }
    
    /**
     * Mettre à jour le statut d'une facture
     */
    public function updateStatutFacture($id, $statut, $modePaiement = null) {
        try {
            // Mapper les statuts
            $statutMap = [
                'payee' => 'reglee',
                'payee_partiellement' => 'emise',
                'annulee' => 'annulee',
                'emise' => 'emise',
                'brouillon' => 'brouillon'
            ];
            
            $statutDb = $statutMap[$statut] ?? $statut;
            
            $sql = "UPDATE factures SET statut = :statut WHERE id_facture = :id";
            $stmt = $this->db->prepare($sql);
            $stmt->execute([':statut' => $statutDb, ':id' => $id]);
            
            return ['success' => true, 'message' => 'Statut mis à jour'];
            
        } catch (PDOException $e) {
            error_log("Erreur mise à jour statut: " . $e->getMessage());
            return ['success' => false, 'message' => 'Erreur: ' . $e->getMessage()];
        }
    }
    
    // ============================================
    // GESTION DES PAIEMENTS
    // ============================================
    
    /**
     * Enregistrer un paiement
     */
    public function enregistrerPaiement($data) {
        try {
            // Mapper les modes de paiement
            $methodeMap = [
                'especes' => 'espece',
                'carte_bancaire' => 'carte',
                'cheque' => 'cheque',
                'virement' => 'virement',
                'tiers_payant' => 'assurance'
            ];
            
            $methode = $methodeMap[$data['mode_paiement']] ?? 'espece';
            
            $sql = "INSERT INTO paiements (id_facture, date_paiement, montant, methode, reference, notes) 
                    VALUES (:id_facture, :date_paiement, :montant, :methode, :reference, :notes)";
            
            $stmt = $this->db->prepare($sql);
            $stmt->execute([
                ':id_facture' => (int)$data['id_facture'],
                ':date_paiement' => $data['date_paiement'],
                ':montant' => (float)$data['montant'],
                ':methode' => $methode,
                ':reference' => $data['reference_paiement'] ?? null,
                ':notes' => $data['notes'] ?? null
            ]);
            
            $idPaiement = $this->db->lastInsertId();
            
            // Vérifier si la facture est totalement payée
            $this->verifierStatutPaiement($data['id_facture']);
            
            return [
                'success' => true,
                'id' => $idPaiement,
                'message' => 'Paiement enregistré avec succès'
            ];
            
        } catch (PDOException $e) {
            error_log("Erreur enregistrement paiement: " . $e->getMessage());
            return ['success' => false, 'message' => 'Erreur: ' . $e->getMessage()];
        }
    }
    
    /**
     * Historique des paiements d'un patient
     */
    public function getHistoriquePaiements($idPatient) {
        try {
            $sql = "SELECT p.*, 
                    CONCAT('FACT-', LPAD(f.id_facture, 6, '0')) as numero_facture, 
                    f.total_ttc as montant_total,
                    p.methode as mode_paiement,
                    p.reference as reference_paiement,
                    f.total_ttc as montant_patient
                    FROM paiements p
                    INNER JOIN factures f ON p.id_facture = f.id_facture
                    WHERE f.id_patient = :id_patient
                    ORDER BY p.date_paiement DESC";
            
            $stmt = $this->db->prepare($sql);
            $stmt->execute([':id_patient' => $idPatient]);
            
            return ['success' => true, 'data' => $stmt->fetchAll()];
            
        } catch (PDOException $e) {
            error_log("Erreur historique paiements: " . $e->getMessage());
            return ['success' => false, 'message' => 'Erreur: ' . $e->getMessage()];
        }
    }
    
    /**
     * Vérifier et mettre à jour le statut de paiement d'une facture
     */
    private function verifierStatutPaiement($idFacture) {
        $sql = "SELECT f.total_ttc, COALESCE(SUM(p.montant), 0) as total_paye
                FROM factures f
                LEFT JOIN paiements p ON f.id_facture = p.id_facture
                WHERE f.id_facture = :id
                GROUP BY f.id_facture";
        
        $stmt = $this->db->prepare($sql);
        $stmt->execute([':id' => $idFacture]);
        $result = $stmt->fetch();
        
        if ($result) {
            if ($result['total_paye'] >= $result['total_ttc']) {
                $this->updateStatutFacture($idFacture, 'reglee');
            } elseif ($result['total_paye'] > 0) {
                $this->updateStatutFacture($idFacture, 'emise');
            }
        }
    }
    
    // ============================================
    // STATISTIQUES
    // ============================================
    
    /**
     * Statistiques de facturation
     */
    public function getStatistiques($dateDebut = null, $dateFin = null) {
        try {
            $dateDebut = $dateDebut ?? date('Y-m-01');
            $dateFin = $dateFin ?? date('Y-m-d');
            
            $stats = [];
            
            // Chiffre d'affaires
            $sql = "SELECT 
                        COUNT(*) as nb_factures,
                        COALESCE(SUM(total_ttc), 0) as ca_total
                    FROM factures 
                    WHERE DATE(date_emission) BETWEEN :debut AND :fin
                    AND statut != 'annulee'";
            
            $stmt = $this->db->prepare($sql);
            $stmt->execute([':debut' => $dateDebut, ':fin' => $dateFin]);
            $stats['facturation'] = $stmt->fetch();
            
            // Paiements reçus
            $sql = "SELECT 
                        COUNT(*) as nb_paiements,
                        COALESCE(SUM(montant), 0) as total_encaisse
                    FROM paiements 
                    WHERE DATE(date_paiement) BETWEEN :debut AND :fin";
            
            $stmt = $this->db->prepare($sql);
            $stmt->execute([':debut' => $dateDebut, ':fin' => $dateFin]);
            $stats['paiements'] = $stmt->fetch();
            
            // Impayés
            $sql = "SELECT 
                        COUNT(*) as nb_impayes,
                        COALESCE(SUM(f.total_ttc - COALESCE((SELECT SUM(p.montant) FROM paiements p WHERE p.id_facture = f.id_facture), 0)), 0) as montant_impaye
                    FROM factures f
                    WHERE f.statut NOT IN ('reglee', 'annulee')";
            
            $stmt = $this->db->query($sql);
            $stats['impayes'] = $stmt->fetch();
            
            return ['success' => true, 'data' => $stats];
            
        } catch (PDOException $e) {
            error_log("Erreur statistiques: " . $e->getMessage());
            return ['success' => false, 'message' => 'Erreur: ' . $e->getMessage()];
        }
    }
}
?>
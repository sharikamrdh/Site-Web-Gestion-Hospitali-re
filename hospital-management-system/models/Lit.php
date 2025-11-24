<?php
class Lit {
    private $db;

    public function __construct($db) {
        $this->db = $db;
    }

    public function getLitsByService($id_service) {
        $query = "SELECT * FROM lits WHERE id_service = :id_service";
        $stmt = $this->db->prepare($query);
        $stmt->bindParam(':id_service', $id_service);
        $stmt->execute();
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    public function getLitById($id) {
        $query = "SELECT * FROM lits WHERE id_lit = :id";
        $stmt = $this->db->prepare($query);
        $stmt->bindParam(':id', $id);
        $stmt->execute();
        return $stmt->fetch(PDO::FETCH_ASSOC);
    }

    public function addLit($id_service, $numero_lit) {
        $query = "INSERT INTO lits (id_service, numero_lit) VALUES (:id_service, :numero_lit)";
        $stmt = $this->db->prepare($query);
        $stmt->bindParam(':id_service', $id_service);
        $stmt->bindParam(':numero_lit', $numero_lit);
        return $stmt->execute();
    }

    public function updateLit($id, $etat) {
        $query = "UPDATE lits SET etat = :etat WHERE id_lit = :id";
        $stmt = $this->db->prepare($query);
        $stmt->bindParam(':id', $id);
        $stmt->bindParam(':etat', $etat);
        return $stmt->execute();
    }

    public function deleteLit($id) {
        $query = "DELETE FROM lits WHERE id_lit = :id";
        $stmt = $this->db->prepare($query);
        $stmt->bindParam(':id', $id);
        return $stmt->execute();
    }
}
?>

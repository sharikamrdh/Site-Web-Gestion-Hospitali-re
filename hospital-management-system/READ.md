# Système de Gestion Hospitalière

Application web complète pour la gestion des patients, médecins, rendez-vous et consultations médicales.

## 🎯 Fonctionnalités

- **Dashboard** : Vue d'ensemble avec statistiques et rendez-vous du jour
- **Gestion des Patients** : CRUD complet avec recherche
- **Gestion des Médecins** : CRUD avec spécialités
- **Gestion des Rendez-vous** : Planification avec vérification de disponibilité
- **Gestion des Consultations** : Historique médical détaillé

## 🛠️ Technologies

- **Frontend** : HTML5, CSS3, JavaScript (Vanilla)
- **Backend** : PHP 7.4+
- **Base de données** : MySQL 5.7+
- **Serveur** : Apache (XAMPP)

## 📋 Prérequis

- XAMPP (ou équivalent avec PHP et MySQL)
- Navigateur web moderne
- PHP 7.4 ou supérieur
- MySQL 5.7 ou supérieur

## 🚀 Installation

### 1. Installer XAMPP
Téléchargez et installez XAMPP depuis [https://www.apachefriends.org](https://www.apachefriends.org)

### 2. Copier les fichiers
Copiez le dossier `hospital-management-system` dans le répertoire `htdocs` de XAMPP :
```
C:\xampp\htdocs\hospital-management-system
```

### 3. Créer la base de données

1. Démarrez Apache et MySQL depuis le panneau de contrôle XAMPP
2. Ouvrez votre navigateur et allez sur : `http://localhost/phpmyadmin`
3. Cliquez sur "Nouv eau" pour créer une nouvelle base de données
4. Ou importez directement le fichier : `database/database.sql`
   - Cliquez sur "Importer"
   - Sélectionnez le fichier `database.sql`
   - Cliquez sur "Exécuter"

### 4. Configuration

Si nécessaire, modifiez les paramètres de connexion dans `config.php` :

```php
define('DB_HOST', 'localhost');
define('DB_NAME', 'gestion_hopital');
define('DB_USER', 'root');
define('DB_PASS', '');
```

### 5. Accéder à l'application

Ouvrez votre navigateur et allez sur :
```
http://localhost/hospital-management-system/
```

## 👥 Utilisateurs par défaut

```
Administrateur:
- Username: admin
- Password: admin123

Secrétaire:
- Username: secretaire1
- Password: admin123
```

## 📁 Structure du Projet

```
hospital-management-system/
│
├── config.php              # Configuration et connexion BDD
├── index.html              # Page principale
│
├── database/
│   └── database.sql        # Script de création BDD
│
├── models/
│   ├── Patient.php         # Modèle Patient
│   ├── Medecin.php         # Modèle Médecin
│   ├── RendezVous.php      # Modèle Rendez-vous
│   └── Consultation.php    # Modèle Consultation
│
├── api/
│   ├── patients.php        # API REST Patients
│   ├── medecins.php        # API REST Médecins
│   ├── rendez-vous.php     # API REST Rendez-vous
│   └── consultations.php   # API REST Consultations
│
├── js/
│   ├── app.js              # JavaScript principal
│   ├── patients.js         # Gestion des patients
│   ├── medecins.js         # Gestion des médecins
│   └── rendez-vous.js      # Gestion des RDV
│
├── css/
│   └── style.css           # Styles personnalisés
│
├── logs/
│   └── error.log           # Logs des erreurs
│
└── README.md               # Ce fichier
```

## 🎨 Fonctionnalités Détaillées

### Patients
- Ajouter, modifier, supprimer des patients
- Rechercher par nom, prénom ou numéro de sécurité sociale
- Informations complètes : identité, contact, informations médicales
- Historique des consultations

### Médecins
- Gestion des médecins avec spécialités
- Statut actif/inactif
- Informations de contact
- Planning de disponibilité

### Rendez-vous
- Création avec vérification de disponibilité
- Filtrage par date et statut
- Statuts : Planifié, Confirmé, En cours, Réalisé, Annulé, Absent
- Vue des rendez-vous du jour sur le dashboard

### Consultations
- Enregistrement détaillé des consultations
- Constantes vitales (poids, taille, tension, température)
- Diagnostic, prescription, examens
- Historique médical par patient

## 🔒 Sécurité

- Validation des données côté serveur
- Protection contre les injections SQL (PDO avec requêtes préparées)
- Sanitisation des entrées utilisateur
- Gestion des erreurs avec logs

## 📱 Responsive Design

L'interface s'adapte automatiquement aux différentes tailles d'écran :
- Desktop (> 768px)
- Tablet (768px - 1024px)
- Mobile (< 768px)

## 🐛 Dépannage

### Erreur de connexion à la base de données
- Vérifiez que MySQL est démarré dans XAMPP
- Vérifiez les paramètres dans `config.php`
- Assurez-vous que la base de données `gestion_hopital` existe

### Page blanche
- Vérifiez que Apache est démarré
- Vérifiez les logs d'erreur dans `logs/error.log`
- Activez l'affichage des erreurs PHP

### Les données ne s'affichent pas
- Ouvrez la console du navigateur (F12)
- Vérifiez les erreurs JavaScript
- Vérifiez que les APIs répondent correctement

## 🔄 Mises à jour futures

- [ ] Système d'authentification complet
- [ ] Gestion des droits par rôle
- [ ] Export PDF des consultations
- [ ] Notifications par email/SMS
- [ ] Statistiques avancées
- [ ] Historique des modifications
- [ ] Gestion des fichiers médicaux

## 📝 Licence

Ce projet est développé à des fins éducatives.

## 👨‍💻 Support

Pour toute question ou problème :
1. Vérifiez la documentation
2. Consultez les logs d'erreur
3. Vérifiez la console du navigateur

---

**Version** : 1.0.0  
**Date** : Novembre 2025
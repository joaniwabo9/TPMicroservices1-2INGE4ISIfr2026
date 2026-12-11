# SantéPlus – TP Architecture de microservices

Projet pédagogique de gestion administrative des rendez-vous médicaux. Utiliser uniquement des données fictives.

## Prérequis
- JDK 17
- Maven 3.9+
- Node.js 20+ et npm
- Docker Desktop (pour RabbitMQ)
- IntelliJ IDEA

## Modules
- `eureka-server` : annuaire Eureka (8761)
- `api-gateway` : point d'entrée (8080)
- `patients-service` : patients (8081)
- `praticiens-service` : praticiens et créneaux (8082)
- `rendezvous-service` : réservations et annulations (8083)
- `notifications-service` : consommateur RabbitMQ (8084)
- `composite-service` : tableau de bord agrégé (8085)
- `frontend` : interface Angular

Chaque service métier persistant utilise sa base H2 locale dans son propre dossier `data`.

## Démarrage
1. Ouvrir le dossier racine `SantePlus-Microservices` dans IntelliJ IDEA comme projet Maven.
2. Démarrer RabbitMQ : `docker compose up -d`
   - Console RabbitMQ : http://localhost:15672 (guest / guest)
3. Démarrer les applications dans cet ordre :
   - `EurekaServerApplication`
   - `PatientsApplication`
   - `PraticiensApplication`
   - `RendezVousApplication`
   - `NotificationsApplication`
   - `CompositeApplication`
   - `GatewayApplication`
4. Dans `frontend`, exécuter `npm install`, puis `npm start`.
5. Ouvrir http://localhost:4200

Les appels frontend passent par le proxy Angular vers la passerelle sur le port 8080.

## Exemples d'API
- `POST http://localhost:8080/api/patients`
  ```json
  {"nom":"ATANGA","prenom":"Paul","dateNaissance":"2000-05-12","telephone":"690000001","courriel":"paul@test.com","actif":true}
  ```
- `POST http://localhost:8080/api/praticiens`
  ```json
  {"nom":"MARTIN","prenom":"Alice","specialite":"Cardiologie","site":"Yaoundé"}
  ```
- `POST http://localhost:8080/api/praticiens/creneaux`
  ```json
  {"date":"2026-12-10","heure":"10:00:00","praticienId":1}
  ```
- `POST http://localhost:8080/api/rendez-vous`
  ```json
  {"patientId":1,"creneauId":1}
  ```
- `POST http://localhost:8080/api/rendez-vous/1/annuler`
- `GET http://localhost:8080/api/dashboard/1`

## Règle de conflit
Le service Rendez-vous possède un champ `creneauActifId` unique en base. Lorsqu'une réservation est confirmée, ce champ prend l'identifiant du créneau. Lorsqu'elle est annulée, il repasse à `null`, ce qui libère le créneau tout en conservant l'historique. Une collision d'insertion est renvoyée en HTTP 409.

## Limites à compléter avant une démonstration finale
Cette livraison est une base de démarrage fonctionnelle et pédagogique, pas une version de production :
- Ajouter l'authentification et les rôles secrétariat/patient dans Gateway.
- Restreindre les données du patient à son propre compte.
- Compléter l'interface patient et les formulaires de gestion.
- Ajouter des données de démonstration (deux patients, deux praticiens, trois créneaux).
- Persister les identifiants d'événements traités pour garantir l'idempotence après redémarrage.
- Configurer Firebase Admin SDK et les identifiants FCM de test ; actuellement le consommateur affiche une notification simulée dans la console.
- Ajouter tests automatisés, validation des entrées, gestion centralisée des erreurs et filtrage d'historique par période/statut.

## Démonstrations à préparer
A. Réserver puis consulter le tableau de bord et la trace de notification.
B. Envoyer deux réservations concurrentes sur le même créneau, vérifier un succès et un HTTP 409, annuler puis réserver à nouveau.
C. Arrêter Notifications, confirmer un rendez-vous, vérifier le message en attente dans RabbitMQ, redémarrer Notifications.

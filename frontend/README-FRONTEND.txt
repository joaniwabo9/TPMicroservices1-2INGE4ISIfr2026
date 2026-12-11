SANTEPLUS - FRONTEND MIS A JOUR

Le redesign concerne uniquement le frontend Angular.
Les microservices Spring Boot, leurs contrôleurs, leurs entités, leurs configurations,
la Gateway, Eureka et Docker Compose n'ont pas été modifiés.

Démarrage sous Windows :
1. Ouvrir un terminal dans le dossier frontend.
2. Exécuter : npm install
3. Exécuter : npm start
4. Ouvrir : http://localhost:4200

Le proxy Angular (proxy.conf.json) transmet les appels /api vers http://localhost:8080.

Fonctionnalités frontend raccordées aux routes présentes dans le backend :
- GET/POST /api/patients
- GET/POST /api/praticiens
- GET/POST /api/praticiens/creneaux
- GET/POST /api/rendez-vous
- POST /api/rendez-vous/{id}/annuler

La section Notifications présente les informations RabbitMQ disponibles.
Le backend fourni ne possède pas d'API REST de consultation d'historique des notifications.

Remarque : les dépendances node_modules ne sont pas incluses dans l'archive.
Lancer npm install dans frontend après extraction.

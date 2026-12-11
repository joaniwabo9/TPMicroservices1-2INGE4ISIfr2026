import { CommonModule } from '@angular/common';
import { HttpClient, HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { bootstrapApplication } from '@angular/platform-browser';

type Section = 'dashboard' | 'patients' | 'praticiens' | 'creneaux' | 'rendezvous' | 'notifications';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
  <div class="app-shell">
    <aside class="sidebar">
      <div class="brand"><span class="brand-icon">✚</span><span>Santé<span>Plus</span></span></div>
      <button class="upload-btn" (click)="openCreate()"><span>＋</span> Nouvelle entrée</button>
      <div class="nav-caption">ESPACE DE TRAVAIL</div>
      <nav>
        <button *ngFor="let item of navigation" [class.active]="section===item.id" (click)="go(item.id)">
          <span class="nav-icon">{{item.icon}}</span><span>{{item.label}}</span>
          <span class="nav-count" *ngIf="item.id==='patients'">{{patients.length}}</span>
        </button>
      </nav>
      <div class="sidebar-bottom">
        <div class="user-card"><div class="user-avatar">AS</div><div><strong>Administrateur</strong><small>Centre médical</small></div><span class="more">•••</span></div>
      </div>
    </aside>

    <main class="workspace">
      <header class="topbar">
        <div class="crumb"><span>Workspace</span><i>/</i><strong>{{currentTitle}}</strong></div>
        <div class="top-actions">
          <label class="search-box"><span>⌕</span><input [(ngModel)]="search" placeholder="Rechercher..." (input)="applySearch()"></label>
          <button class="icon-button" title="Actualiser" (click)="refresh()">↻</button>
          <div class="top-avatar">AS</div>
        </div>
      </header>

      <div class="page-content">
        <div class="page-heading">
          <div><div class="eyebrow">SANTÉPLUS / ADMINISTRATION</div><h1>{{heading}}</h1><p>{{subtitle}}</p></div>
          <div class="heading-actions"><span class="date-chip">● Environnement local</span><button class="primary-btn" (click)="openCreate()" *ngIf="section!=='dashboard' && section!=='notifications'">＋ Ajouter</button></div>
        </div>

        <div class="alert error-alert" *ngIf="errorMessage"><span>!</span><div><strong>Connexion au service impossible</strong><small>{{errorMessage}}</small></div><button (click)="refresh()">Réessayer</button></div>
        <div class="alert success-alert" *ngIf="successMessage"><span>✓</span>{{successMessage}}<button (click)="successMessage=''">×</button></div>

        <ng-container *ngIf="section==='dashboard'">
          <div class="stats-grid">
            <article class="stat-card"><div class="stat-top"><span>Patients enregistrés</span><span class="stat-icon blue">♙</span></div><strong>{{patients.length}}</strong><small><b>●</b> Dossiers patients</small></article>
            <article class="stat-card"><div class="stat-top"><span>Praticiens</span><span class="stat-icon violet">✚</span></div><strong>{{praticiens.length}}</strong><small><b>●</b> Professionnels référencés</small></article>
            <article class="stat-card"><div class="stat-top"><span>Rendez-vous</span><span class="stat-icon orange">▣</span></div><strong>{{appointments.length}}</strong><small><b>●</b> Réservations enregistrées</small></article>
            <article class="stat-card"><div class="stat-top"><span>Créneaux disponibles</span><span class="stat-icon green">◷</span></div><strong>{{creneaux.length}}</strong><small><b>●</b> Créneaux référencés</small></article>
          </div>

          <section class="section-block">
            <div class="section-title"><div><h2>Accès rapides</h2><p>Retrouvez rapidement les espaces de gestion</p></div><button class="text-btn" (click)="go('patients')">Voir les patients ↗</button></div>
            <div class="quick-grid">
              <button class="quick-card" (click)="go('patients')"><span class="quick-icon blue">♙</span><span><b>Dossiers patients</b><small>Consulter et enregistrer les patients</small></span><i>↗</i></button>
              <button class="quick-card" (click)="go('praticiens')"><span class="quick-icon violet">✚</span><span><b>Équipe médicale</b><small>Gérer les praticiens et spécialités</small></span><i>↗</i></button>
              <button class="quick-card" (click)="go('creneaux')"><span class="quick-icon green">◷</span><span><b>Disponibilités</b><small>Gérer les créneaux de consultation</small></span><i>↗</i></button>
              <button class="quick-card" (click)="go('rendezvous')"><span class="quick-icon orange">▣</span><span><b>Rendez-vous</b><small>Réserver et suivre les consultations</small></span><i>↗</i></button>
            </div>
          </section>

          <section class="section-block panel">
            <div class="section-title"><div><h2>Rendez-vous récents</h2><p>Dernières réservations enregistrées dans le système</p></div><button class="outline-btn" (click)="go('rendezvous')">Tout afficher</button></div>
            <div class="table-wrap"><table><thead><tr><th>RÉFÉRENCE</th><th>PATIENT</th><th>CRÉNEAU</th><th>DATE DE CRÉATION</th><th>STATUT</th></tr></thead>
              <tbody><tr *ngFor="let a of appointments.slice(0,5)"><td class="ref">RDV-{{a.id}}</td><td>Patient #{{a.patientId}}</td><td>Créneau #{{a.creneauId}}</td><td>{{formatDate(a.dateCreation)}}</td><td><span class="status" [class.cancelled]="a.statut==='ANNULE'">{{a.statut || 'CONFIRME'}}</span></td></tr>
              <tr *ngIf="!appointments.length"><td colspan="5" class="empty-state">Aucun rendez-vous pour le moment.</td></tr></tbody></table></div>
          </section>
        </ng-container>

        <ng-container *ngIf="section==='patients'">
          <section class="panel">
            <div class="section-title"><div><h2>Liste des patients</h2><p>{{filteredPatients.length}} dossier(s) affiché(s)</p></div><button class="primary-btn" (click)="showPatientForm=true">＋ Nouveau patient</button></div>
            <div class="table-wrap"><table><thead><tr><th>NOM COMPLET</th><th>DATE DE NAISSANCE</th><th>TÉLÉPHONE</th><th>COURRIEL</th><th>STATUT</th></tr></thead><tbody>
              <tr *ngFor="let p of filteredPatients"><td><div class="person-cell"><span class="person-avatar">{{initials(p.prenom,p.nom)}}</span><span><b>{{p.prenom}} {{p.nom}}</b><small>Patient #{{p.id}}</small></span></div></td><td>{{p.dateNaissance || '—'}}</td><td>{{p.telephone || '—'}}</td><td>{{p.courriel || '—'}}</td><td><span class="status" [class.cancelled]="p.actif===false">{{p.actif===false?'INACTIF':'ACTIF'}}</span></td></tr>
              <tr *ngIf="!filteredPatients.length"><td colspan="5" class="empty-state">Aucun patient trouvé. Ajoutez votre premier dossier.</td></tr>
            </tbody></table></div>
          </section>
          <section class="panel form-panel" *ngIf="showPatientForm"><div class="section-title"><div><h2>Nouveau dossier patient</h2><p>Les informations seront enregistrées dans le service Patients.</p></div><button class="close-btn" (click)="showPatientForm=false">×</button></div>
            <div class="form-grid"><label>Nom<input [(ngModel)]="patient.nom" placeholder="Nom"></label><label>Prénom<input [(ngModel)]="patient.prenom" placeholder="Prénom"></label><label>Date de naissance<input type="date" [(ngModel)]="patient.dateNaissance"></label><label>Téléphone<input [(ngModel)]="patient.telephone" placeholder="6xx xx xx xx"></label><label class="full">Adresse e-mail<input type="email" [(ngModel)]="patient.courriel" placeholder="patient@exemple.com"></label></div>
            <div class="form-actions"><button class="outline-btn" (click)="showPatientForm=false">Annuler</button><button class="primary-btn" [disabled]="saving" (click)="createPatient()">{{saving?'Enregistrement...':'Enregistrer le patient'}}</button></div>
          </section>
        </ng-container>

        <ng-container *ngIf="section==='praticiens'">
          <section class="panel"><div class="section-title"><div><h2>Équipe médicale</h2><p>{{filteredPraticiens.length}} praticien(s) référencé(s)</p></div><button class="primary-btn" (click)="showPraticienForm=true">＋ Nouveau praticien</button></div>
            <div class="table-wrap"><table><thead><tr><th>PRATICIEN</th><th>SPÉCIALITÉ</th><th>SITE</th><th>IDENTIFIANT</th></tr></thead><tbody>
              <tr *ngFor="let p of filteredPraticiens"><td><div class="person-cell"><span class="person-avatar purple">{{initials(p.prenom,p.nom)}}</span><span><b>{{p.prenom}} {{p.nom}}</b><small>Professionnel de santé</small></span></div></td><td>{{p.specialite || '—'}}</td><td>{{p.site || '—'}}</td><td class="ref">MED-{{p.id}}</td></tr>
              <tr *ngIf="!filteredPraticiens.length"><td colspan="4" class="empty-state">Aucun praticien trouvé.</td></tr>
            </tbody></table></div>
          </section>
          <section class="panel form-panel" *ngIf="showPraticienForm"><div class="section-title"><div><h2>Ajouter un praticien</h2><p>Enregistrement dans le service Praticiens.</p></div><button class="close-btn" (click)="showPraticienForm=false">×</button></div>
            <div class="form-grid"><label>Nom<input [(ngModel)]="praticien.nom" placeholder="Nom"></label><label>Prénom<input [(ngModel)]="praticien.prenom" placeholder="Prénom"></label><label>Spécialité<input [(ngModel)]="praticien.specialite" placeholder="Ex. Cardiologie"></label><label>Site<input [(ngModel)]="praticien.site" placeholder="Ex. Centre-ville"></label></div>
            <div class="form-actions"><button class="outline-btn" (click)="showPraticienForm=false">Annuler</button><button class="primary-btn" [disabled]="saving" (click)="createPraticien()">{{saving?'Enregistrement...':'Enregistrer le praticien'}}</button></div>
          </section>
        </ng-container>

        <ng-container *ngIf="section==='creneaux'">
          <section class="panel"><div class="section-title"><div><h2>Créneaux de consultation</h2><p>Disponibilités déclarées par les praticiens</p></div><button class="primary-btn" (click)="showSlotForm=true">＋ Ajouter un créneau</button></div>
            <div class="table-wrap"><table><thead><tr><th>DATE</th><th>HEURE</th><th>PRATICIEN</th><th>RÉFÉRENCE</th></tr></thead><tbody>
              <tr *ngFor="let c of filteredCreneaux"><td>{{c.date}}</td><td>{{c.heure}}</td><td>Praticien #{{c.praticienId}}</td><td class="ref">CR-{{c.id}}</td></tr>
              <tr *ngIf="!filteredCreneaux.length"><td colspan="4" class="empty-state">Aucun créneau enregistré.</td></tr>
            </tbody></table></div>
          </section>
          <section class="panel form-panel" *ngIf="showSlotForm"><div class="section-title"><div><h2>Nouvelle disponibilité</h2><p>Associez une date et une heure à un praticien existant.</p></div><button class="close-btn" (click)="showSlotForm=false">×</button></div>
            <div class="form-grid"><label>Date<input type="date" [(ngModel)]="slot.date"></label><label>Heure<input type="time" [(ngModel)]="slot.heure"></label><label class="full">Praticien<select [(ngModel)]="slot.praticienId"><option [ngValue]="null">Choisir un praticien</option><option *ngFor="let p of praticiens" [ngValue]="p.id">{{p.prenom}} {{p.nom}} — {{p.specialite}}</option></select></label></div>
            <div class="form-actions"><button class="outline-btn" (click)="showSlotForm=false">Annuler</button><button class="primary-btn" [disabled]="saving" (click)="createSlot()">{{saving?'Enregistrement...':'Enregistrer le créneau'}}</button></div>
          </section>
        </ng-container>

        <ng-container *ngIf="section==='rendezvous'">
          <section class="panel"><div class="section-title"><div><h2>Gestion des rendez-vous</h2><p>Réservations et suivi des consultations</p></div><button class="primary-btn" (click)="showAppointmentForm=true">＋ Réserver</button></div>
            <div class="table-wrap"><table><thead><tr><th>RÉFÉRENCE</th><th>PATIENT</th><th>CRÉNEAU</th><th>CRÉÉ LE</th><th>STATUT</th><th>ACTION</th></tr></thead><tbody>
              <tr *ngFor="let a of filteredAppointments"><td class="ref">RDV-{{a.id}}</td><td>Patient #{{a.patientId}}</td><td>Créneau #{{a.creneauId}}</td><td>{{formatDate(a.dateCreation)}}</td><td><span class="status" [class.cancelled]="a.statut==='ANNULE'">{{a.statut || 'CONFIRME'}}</span></td><td><button class="table-action" *ngIf="a.statut!=='ANNULE'" (click)="cancelAppointment(a.id)">Annuler</button><span *ngIf="a.statut==='ANNULE'" class="muted">—</span></td></tr>
              <tr *ngIf="!filteredAppointments.length"><td colspan="6" class="empty-state">Aucun rendez-vous enregistré.</td></tr>
            </tbody></table></div>
          </section>
          <section class="panel form-panel" *ngIf="showAppointmentForm"><div class="section-title"><div><h2>Réserver un rendez-vous</h2><p>Choisissez un patient actif et un créneau disponible.</p></div><button class="close-btn" (click)="showAppointmentForm=false">×</button></div>
            <div class="form-grid"><label class="full">Patient<select [(ngModel)]="appointment.patientId"><option [ngValue]="null">Choisir un patient</option><option *ngFor="let p of patients" [ngValue]="p.id" [disabled]="p.actif===false">{{p.prenom}} {{p.nom}} — #{{p.id}}</option></select></label><label class="full">Créneau<select [(ngModel)]="appointment.creneauId"><option [ngValue]="null">Choisir un créneau</option><option *ngFor="let c of availableSlots" [ngValue]="c.id">{{c.date}} à {{c.heure}} — Praticien #{{c.praticienId}}</option></select></label></div>
            <div class="form-actions"><button class="outline-btn" (click)="showAppointmentForm=false">Annuler</button><button class="primary-btn" [disabled]="saving" (click)="bookAppointment()">{{saving?'Réservation...':'Confirmer le rendez-vous'}}</button></div>
          </section>
        </ng-container>

        <ng-container *ngIf="section==='notifications'">
          <section class="panel notification-panel"><div class="notification-mark">♧</div><h2>Notifications</h2><p>Les événements de rendez-vous sont transmis par RabbitMQ au service Notifications.</p><div class="info-row"><span>File de messages</span><b>santeplus.notifications</b></div><div class="info-row"><span>Transport</span><b>RabbitMQ · localhost:5672</b></div><div class="info-row"><span>Service consommateur</span><b>notifications-service · 8084</b></div><p class="muted">Cette version du backend ne fournit pas encore d'API REST pour consulter l'historique des notifications.</p></section>
        </ng-container>
        <footer><span>© 2026 SantéPlus</span><span>Plateforme de gestion médicale · Tous droits réservés</span></footer>
      </div>
    </main>
  </div>
  `
})
class AppComponent {
  private http = inject(HttpClient);
  section: Section = 'dashboard';
  navigation = [
    { id: 'dashboard' as Section, label: 'Tableau de bord', icon: '▦' },
    { id: 'patients' as Section, label: 'Patients', icon: '♙' },
    { id: 'praticiens' as Section, label: 'Praticiens', icon: '✚' },
    { id: 'creneaux' as Section, label: 'Créneaux', icon: '◷' },
    { id: 'rendezvous' as Section, label: 'Rendez-vous', icon: '▣' },
    { id: 'notifications' as Section, label: 'Notifications', icon: '♧' }
  ];
  patients: any[] = []; praticiens: any[] = []; creneaux: any[] = []; appointments: any[] = [];
  filteredPatients: any[] = []; filteredPraticiens: any[] = []; filteredCreneaux: any[] = []; filteredAppointments: any[] = [];
  search = ''; saving = false; errorMessage = ''; successMessage = '';
  showPatientForm = false; showPraticienForm = false; showSlotForm = false; showAppointmentForm = false;
  patient: any = this.emptyPatient(); praticien: any = this.emptyPraticien();
  slot: any = { date: '', heure: '', praticienId: null };
  appointment: any = { patientId: null, creneauId: null };

  constructor() { this.refresh(); }
  get currentTitle(): string { return this.navigation.find(x => x.id === this.section)?.label || ''; }
  get heading(): string {
    const titles: Record<Section, string> = { dashboard: 'Bonjour, bienvenue 👋', patients: 'Dossiers patients', praticiens: 'Équipe médicale', creneaux: 'Disponibilités', rendezvous: 'Rendez-vous', notifications: 'Centre de notifications' };
    return titles[this.section];
  }
  get subtitle(): string {
    const descriptions: Record<Section, string> = { dashboard: 'Voici un aperçu de l’activité de votre centre médical.', patients: 'Consultez et gérez les dossiers des patients.', praticiens: 'Gérez les professionnels de santé de votre établissement.', creneaux: 'Organisez les horaires de consultation.', rendezvous: 'Planifiez, consultez et gérez les réservations.', notifications: 'Suivi de la messagerie événementielle de SantéPlus.' };
    return descriptions[this.section];
  }
  get availableSlots(): any[] {
    const booked = new Set(this.appointments.filter(a => a.statut !== 'ANNULE').map(a => a.creneauId));
    return this.creneaux.filter(c => !booked.has(c.id));
  }
  private emptyPatient() { return { nom: '', prenom: '', dateNaissance: '', telephone: '', courriel: '', actif: true }; }
  private emptyPraticien() { return { nom: '', prenom: '', specialite: '', site: '' }; }
  go(section: Section) { this.section = section; this.search = ''; this.applySearch(); this.errorMessage = ''; }
  refresh() {
    this.errorMessage = '';
    this.http.get<any[]>('/api/patients').subscribe({ next: v => { this.patients = v || []; this.applySearch(); }, error: e => this.handleError(e) });
    this.http.get<any[]>('/api/praticiens').subscribe({ next: v => { this.praticiens = v || []; this.applySearch(); }, error: e => this.handleError(e) });
    this.http.get<any[]>('/api/praticiens/creneaux').subscribe({ next: v => { this.creneaux = v || []; this.applySearch(); }, error: e => this.handleError(e) });
    this.http.get<any[]>('/api/rendez-vous').subscribe({ next: v => { this.appointments = v || []; this.applySearch(); }, error: e => this.handleError(e) });
  }
  load() { this.refresh(); }
  applySearch() {
    const q = this.search.trim().toLowerCase();
    const match = (v: any) => !q || JSON.stringify(v).toLowerCase().includes(q);
    this.filteredPatients = this.patients.filter(match);
    this.filteredPraticiens = this.praticiens.filter(match);
    this.filteredCreneaux = this.creneaux.filter(match);
    this.filteredAppointments = this.appointments.filter(match);
  }
  openCreate() {
    if (this.section === 'dashboard') this.go('patients');
    if (this.section === 'patients') this.showPatientForm = true;
    else if (this.section === 'praticiens') this.showPraticienForm = true;
    else if (this.section === 'creneaux') this.showSlotForm = true;
    else if (this.section === 'rendezvous') this.showAppointmentForm = true;
  }
  createPatient() {
    if (!this.patient.nom.trim() || !this.patient.prenom.trim()) { this.fail('Le nom et le prénom sont obligatoires.'); return; }
    this.saving = true;
    this.http.post('/api/patients', this.patient).subscribe({ next: () => { this.saving = false; this.showPatientForm = false; this.patient = this.emptyPatient(); this.done('Patient enregistré avec succès.'); this.refresh(); }, error: e => { this.saving = false; this.handleError(e); } });
  }
  createPraticien() {
    if (!this.praticien.nom.trim() || !this.praticien.prenom.trim()) { this.fail('Le nom et le prénom sont obligatoires.'); return; }
    this.saving = true;
    this.http.post('/api/praticiens', this.praticien).subscribe({ next: () => { this.saving = false; this.showPraticienForm = false; this.praticien = this.emptyPraticien(); this.done('Praticien enregistré avec succès.'); this.refresh(); }, error: e => { this.saving = false; this.handleError(e); } });
  }
  createSlot() {
    if (!this.slot.date || !this.slot.heure || !this.slot.praticienId) { this.fail('Renseignez la date, l’heure et le praticien.'); return; }
    this.saving = true;
    this.http.post('/api/praticiens/creneaux', this.slot).subscribe({ next: () => { this.saving = false; this.showSlotForm = false; this.slot = { date: '', heure: '', praticienId: null }; this.done('Créneau ajouté avec succès.'); this.refresh(); }, error: e => { this.saving = false; this.handleError(e); } });
  }
  bookAppointment() {
    if (!this.appointment.patientId || !this.appointment.creneauId) { this.fail('Sélectionnez un patient et un créneau.'); return; }
    this.saving = true;
    this.http.post('/api/rendez-vous', this.appointment).subscribe({ next: () => { this.saving = false; this.showAppointmentForm = false; this.appointment = { patientId: null, creneauId: null }; this.done('Rendez-vous confirmé.'); this.refresh(); }, error: e => { this.saving = false; this.handleError(e); } });
  }
  cancelAppointment(id: number) {
    if (!confirm('Voulez-vous vraiment annuler ce rendez-vous ?')) return;
    this.http.post(`/api/rendez-vous/${id}/annuler`, {}).subscribe({ next: () => { this.done('Rendez-vous annulé.'); this.refresh(); }, error: e => this.handleError(e) });
  }
  initials(first = '', last = '') { return ((first?.[0] || '') + (last?.[0] || '')).toUpperCase() || 'SP'; }
  formatDate(value: string) { return value ? new Date(value).toLocaleString('fr-FR') : '—'; }
  private done(message: string) { this.errorMessage = ''; this.successMessage = message; setTimeout(() => this.successMessage = '', 4500); }
  private fail(message: string) { this.errorMessage = message; }
  private handleError(error: HttpErrorResponse) {
    const detail = error.error?.message || error.error?.error || error.statusText || 'Erreur inconnue';
    this.errorMessage = error.status === 0 ? 'Vérifiez que l’API Gateway et les microservices sont démarrés (localhost:8080).' : `HTTP ${error.status} — ${detail}`;
  }
}
bootstrapApplication(AppComponent, { providers: [provideHttpClient()] }).catch(console.error);

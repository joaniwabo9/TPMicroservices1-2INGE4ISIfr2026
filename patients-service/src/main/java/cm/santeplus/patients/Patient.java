package cm.santeplus.patients;
import jakarta.persistence.*;
import java.time.LocalDate;
@Entity
public class Patient {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
 private String nom; private String prenom; private LocalDate dateNaissance;
 private String telephone; private String courriel; private boolean actif=true;
 public Long getId(){return id;} public void setId(Long v){id=v;}
 public String getNom(){return nom;} public void setNom(String v){nom=v;}
 public String getPrenom(){return prenom;} public void setPrenom(String v){prenom=v;}
 public LocalDate getDateNaissance(){return dateNaissance;} public void setDateNaissance(LocalDate v){dateNaissance=v;}
 public String getTelephone(){return telephone;} public void setTelephone(String v){telephone=v;}
 public String getCourriel(){return courriel;} public void setCourriel(String v){courriel=v;}
 public boolean isActif(){return actif;} public void setActif(boolean v){actif=v;}
}

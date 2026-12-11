package cm.santeplus.praticiens;
import jakarta.persistence.*;
@Entity
public class Praticien {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
 private String nom; private String prenom; private String specialite; private String site;
 public Long getId(){return id;} public void setId(Long v){id=v;}
 public String getNom(){return nom;} public void setNom(String v){nom=v;}
 public String getPrenom(){return prenom;} public void setPrenom(String v){prenom=v;}
 public String getSpecialite(){return specialite;} public void setSpecialite(String v){specialite=v;}
 public String getSite(){return site;} public void setSite(String v){site=v;}
}

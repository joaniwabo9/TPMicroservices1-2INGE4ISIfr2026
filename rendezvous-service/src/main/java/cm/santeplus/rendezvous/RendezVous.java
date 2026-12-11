package cm.santeplus.rendezvous;
import jakarta.persistence.*; import java.time.LocalDateTime;
@Entity
public class RendezVous {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
 private Long patientId; private Long creneauId;
 @Column(unique=true) private Long creneauActifId;
 private String statut="CONFIRME"; private LocalDateTime dateCreation=LocalDateTime.now();
 public Long getId(){return id;} public void setId(Long v){id=v;}
 public Long getPatientId(){return patientId;} public void setPatientId(Long v){patientId=v;}
 public Long getCreneauId(){return creneauId;} public void setCreneauId(Long v){creneauId=v;}
 public Long getCreneauActifId(){return creneauActifId;} public void setCreneauActifId(Long v){creneauActifId=v;}
 public String getStatut(){return statut;} public void setStatut(String v){statut=v;}
 public LocalDateTime getDateCreation(){return dateCreation;} public void setDateCreation(LocalDateTime v){dateCreation=v;}
}

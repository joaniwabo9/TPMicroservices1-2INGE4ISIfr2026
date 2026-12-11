package cm.santeplus.praticiens;
import jakarta.persistence.*; import java.time.LocalDate; import java.time.LocalTime;
@Entity
public class Creneau {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
 private LocalDate date; private LocalTime heure; private Long praticienId;
 public Long getId(){return id;} public void setId(Long v){id=v;}
 public LocalDate getDate(){return date;} public void setDate(LocalDate v){date=v;}
 public LocalTime getHeure(){return heure;} public void setHeure(LocalTime v){heure=v;}
 public Long getPraticienId(){return praticienId;} public void setPraticienId(Long v){praticienId=v;}
}

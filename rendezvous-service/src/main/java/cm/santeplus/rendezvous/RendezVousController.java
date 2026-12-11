package cm.santeplus.rendezvous;
import org.springframework.web.bind.annotation.*; import org.springframework.web.client.RestClient; import org.springframework.web.client.RestClientException; import org.springframework.beans.factory.annotation.Value;
import org.springframework.amqp.rabbit.core.RabbitTemplate; import org.springframework.http.*; import org.springframework.dao.DataIntegrityViolationException; import org.springframework.web.server.ResponseStatusException;
import java.util.*; import java.time.LocalDateTime;
@RestController @RequestMapping("/rendez-vous") @CrossOrigin(origins="*")
public class RendezVousController {
 private final RendezVousRepository repo; private final RabbitTemplate rabbit; private final RestClient rest;
 private final String patientUrl; private final String praticienUrl;
 public RendezVousController(RendezVousRepository r,RabbitTemplate rabbit,
  @Value("${santeplus.services.patients-url}") String p,
  @Value("${santeplus.services.praticiens-url}") String pr){this.repo=r;this.rabbit=rabbit;this.rest=RestClient.builder().build();this.patientUrl=p;this.praticienUrl=pr;}
 @GetMapping public List<RendezVous> all(){return repo.findAll();}
 @GetMapping("/patient/{id}") public List<RendezVous> byPatient(@PathVariable Long id){return repo.findByPatientId(id);}
 @PostMapping public ResponseEntity<?> book(@RequestBody Map<String,Long> body){
  Long patientId=body.get("patientId"), creneauId=body.get("creneauId");
  if(patientId==null || creneauId==null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"patientId et creneauId sont obligatoires");
  Map patient;
  try {
   patient=rest.get().uri(patientUrl+"/patients/"+patientId).retrieve().body(Map.class);
  } catch(RestClientException ex){ throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Patient introuvable"); }
  if(patient==null || !Boolean.TRUE.equals(patient.get("actif"))) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Patient inactif ou introuvable");
  try {
   rest.get().uri(praticienUrl+"/praticiens/creneaux/"+creneauId).retrieve().body(Map.class);
  } catch(RestClientException ex){ throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Créneau introuvable"); }
  try {
   RendezVous rv=new RendezVous();rv.setPatientId(patientId);rv.setCreneauId(creneauId);rv.setCreneauActifId(creneauId);
   rv=repo.saveAndFlush(rv);
   Map<String,Object> event=new HashMap<>();event.put("eventId",UUID.randomUUID().toString());event.put("type","RendezVousConfirme");event.put("rendezVousId",rv.getId());event.put("patientId",patientId);event.put("creneauId",creneauId);event.put("date",LocalDateTime.now().toString());
   rabbit.convertAndSend("",RabbitConfig.QUEUE,event);
   return ResponseEntity.status(HttpStatus.CREATED).body(rv);
  } catch(DataIntegrityViolationException ex){throw new ResponseStatusException(HttpStatus.CONFLICT,"Ce créneau est déjà réservé");}
 }
 @PostMapping("/{id}/annuler") public RendezVous cancel(@PathVariable Long id){
  RendezVous rv=repo.findById(id).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND));
  rv.setStatut("ANNULE"); rv.setCreneauActifId(null); repo.save(rv);
  Map<String,Object> event=new HashMap<>();event.put("eventId",UUID.randomUUID().toString());event.put("type","RendezVousAnnule");event.put("rendezVousId",rv.getId());event.put("patientId",rv.getPatientId());event.put("creneauId",rv.getCreneauId());
  rabbit.convertAndSend("",RabbitConfig.QUEUE,event); return rv;
 }
}

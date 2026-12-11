package cm.santeplus.patients;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import java.util.List;
@RestController @RequestMapping("/patients")
@CrossOrigin(origins="*")
public class PatientController {
 private final PatientRepository repo;
 public PatientController(PatientRepository repo){this.repo=repo;}
 @GetMapping public List<Patient> all(){return repo.findAll();}
 @GetMapping("/{id}") public Patient one(@PathVariable Long id){return repo.findById(id).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND));}
 @PostMapping public Patient create(@RequestBody Patient p){return repo.save(p);}
 @PutMapping("/{id}") public Patient update(@PathVariable Long id,@RequestBody Patient p){Patient x=one(id); x.setNom(p.getNom());x.setPrenom(p.getPrenom());x.setDateNaissance(p.getDateNaissance());x.setTelephone(p.getTelephone());x.setCourriel(p.getCourriel());x.setActif(p.isActif());return repo.save(x);}
}

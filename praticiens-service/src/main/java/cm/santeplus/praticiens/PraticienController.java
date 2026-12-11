package cm.santeplus.praticiens;
import org.springframework.web.bind.annotation.*; import org.springframework.http.HttpStatus; import org.springframework.web.server.ResponseStatusException; import java.util.*;
@RestController @CrossOrigin(origins="*") @RequestMapping("/praticiens")
public class PraticienController {
 private final PraticienRepository praticiens; private final CreneauRepository creneaux;
 public PraticienController(PraticienRepository p,CreneauRepository c){praticiens=p;creneaux=c;}
 @GetMapping public List<Praticien> all(){return praticiens.findAll();}
 @GetMapping("/{id}") public Praticien one(@PathVariable Long id){return praticiens.findById(id).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND));}
 @PostMapping public Praticien create(@RequestBody Praticien p){return praticiens.save(p);}
 @PutMapping("/{id}") public Praticien update(@PathVariable Long id,@RequestBody Praticien p){Praticien x=one(id);x.setNom(p.getNom());x.setPrenom(p.getPrenom());x.setSpecialite(p.getSpecialite());x.setSite(p.getSite());return praticiens.save(x);}
 @GetMapping("/creneaux") public List<Creneau> slots(){return creneaux.findAll();}
 @GetMapping("/creneaux/{id}") public Creneau slot(@PathVariable Long id){return creneaux.findById(id).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND));}
 @PostMapping("/creneaux") public Creneau addSlot(@RequestBody Creneau c){return creneaux.save(c);}
}

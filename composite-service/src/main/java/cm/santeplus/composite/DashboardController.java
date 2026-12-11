package cm.santeplus.composite;
import org.springframework.web.bind.annotation.*; import org.springframework.web.client.RestClient; import org.springframework.beans.factory.annotation.Value; import java.util.*;
@RestController @RequestMapping("/dashboard") @CrossOrigin(origins="*")
public class DashboardController {
 private final RestClient client=RestClient.create(); private final String patients,praticiens,rdv;
 public DashboardController(@Value("${santeplus.services.patients-url}") String p,@Value("${santeplus.services.praticiens-url}") String pr,@Value("${santeplus.services.rendezvous-url}") String r){patients=p;praticiens=pr;rdv=r;}
 @GetMapping("/{patientId}") public Map<String,Object> dashboard(@PathVariable Long patientId){
  Map<String,Object> result=new LinkedHashMap<>();
  result.put("patient",client.get().uri(patients+"/patients/"+patientId).retrieve().body(Map.class));
  result.put("rendezVous",client.get().uri(rdv+"/rendez-vous/patient/"+patientId).retrieve().body(List.class));
  result.put("praticiens",client.get().uri(praticiens+"/praticiens").retrieve().body(List.class));
  return result;
 }
}

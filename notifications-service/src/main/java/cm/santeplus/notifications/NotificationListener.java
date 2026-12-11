package cm.santeplus.notifications;
import org.springframework.amqp.rabbit.annotation.RabbitListener; import org.springframework.stereotype.Component; import java.util.Map; import java.util.Set; import java.util.concurrent.ConcurrentHashMap;
@Component public class NotificationListener {
 private final Set<String> processed=ConcurrentHashMap.newKeySet();
 @RabbitListener(queues="santeplus.notifications")
 public void receive(Map<String,Object> event){
  String id=String.valueOf(event.get("eventId"));
  if(!processed.add(id)) return;
  System.out.println("=== NOTIFICATION SIMULÉE ===");
  System.out.println("Type : "+event.get("type")+" | Patient : "+event.get("patientId")+" | Rendez-vous : "+event.get("rendezVousId"));
  System.out.println("Branchement FCM à configurer avec les identifiants Firebase de test.");
 }
}

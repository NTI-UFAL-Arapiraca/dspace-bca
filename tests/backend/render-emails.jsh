// Renderiza todos os modelos de e-mail sem enviar nada (docs/guias/operacao.md).
// Rode dentro do serviço dspace com mail.server.disabled=true. Cada modelo
// recebe 11 parâmetros fictícios; o script imprime assunto, Content-Type e
// corpo, e sai com código 1 se algum modelo não puder ser renderizado.
// EMAILS_DIR muda o diretório lido (padrão: /dspace/config/emails).
import org.dspace.core.Email;
import org.dspace.servicemanager.DSpaceKernelInit;
import java.nio.file.*;
import java.util.*;

var kernel = DSpaceKernelInit.getKernel(null);
if (!kernel.isRunning()) kernel.start("/dspace");

var dir = Paths.get(Objects.requireNonNullElse(System.getenv("EMAILS_DIR"), "/dspace/config/emails"));
var names = new TreeSet<String>();
try (var s = Files.list(dir)) { s.forEach(p -> names.add(p.getFileName().toString())); }

// coar_notify_relationship lê params[6].object.subject.
var relation = Map.of("object", Map.of("subject", "https://exemplo.org/recurso/1"));
var bodyField = Email.class.getDeclaredField("body");
bodyField.setAccessible(true);
var msgField = Email.class.getDeclaredField("message");
msgField.setAccessible(true);

int fails = 0;
for (String n : names) {
    try {
        Email e = Email.getEmail(dir.resolve(n).toString());
        e.addRecipient("teste@exemplo.org");
        for (int i = 0; i < 11; i++) {
            if (n.equals("coar_notify_relationship") && i == 6) e.addArgument(relation);
            else e.addArgument("P" + i);
        }
        e.send();
        var m = (jakarta.mail.internet.MimeMessage) msgField.get(e);
        System.out.println("##### " + n);
        System.out.println("Assunto: " + m.getSubject());
        System.out.println("Tipo: " + m.getContentType());
        System.out.println(bodyField.get(e));
    } catch (Exception ex) {
        fails++;
        System.out.println("##### " + n + " FALHOU: " + ex);
    }
}
System.out.println("Modelos: " + names.size() + "; falhas: " + fails);
/exit fails > 0 ? 1 : 0

import { useRef, useState } from "react";
import { motion } from "framer-motion";
import { Send, Instagram, Mail, MessageCircle, Loader2 } from "lucide-react";
import { z } from "zod";
import { toast } from "sonner";

/* ───────── Tratamento dos dados do formulário ───────── */
// Tudo passa por aqui ANTES da validação e do envio:
//   1) normaliza o Unicode (letras "disfarçadas" viram as comuns)
//   2) remove caracteres de controle e invisíveis (usados para esconder texto)
//   3) remove tags HTML (o texto vai para um e-mail; não deixamos HTML entrar)
//   4) junta espaços repetidos e corta as pontas
const INVISIVEIS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u200B-\u200F\u202A-\u202E\u2060-\u2064\uFEFF]/g;
const TAGS_HTML = /<\/?[a-z][^>]*>/gi;

function limparTexto(valor: string, multilinha = false): string {
  let t = valor.normalize("NFKC").replace(INVISIVEIS, "").replace(TAGS_HTML, "");
  t = multilinha
    ? t.replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n") // mantém parágrafos, no máximo 1 linha em branco
    : t.replace(/\s+/g, " ");
  return t.trim();
}

const temLink = (t: string) => /(https?:\/\/|www\.)/i.test(t);
const contarLinks = (t: string) => (t.match(/(https?:\/\/|www\.)/gi) ?? []).length;

const contactSchema = z.object({
  name: z.string().min(2, "Nome muito curto").max(100, "Nome muito longo")
    .refine((t) => !temLink(t), "O nome não pode ter links"),
  email: z.string().email("Email inválido").max(255),
  organization: z.string().max(100).refine((t) => !temLink(t), "Use só o nome da empresa, sem links").optional(),
  services: z.string().max(200).optional(),
  message: z.string().min(10, "Escreva pelo menos 10 caracteres").max(2000, "Mensagem muito longa (máx. 2000)")
    .refine((t) => contarLinks(t) <= 2, "Use no máximo 2 links na mensagem"),
});

/** Limpa cada campo; o e-mail também vai para minúsculas. */
function tratarFormulario(f: { name: string; email: string; organization: string; services: string; message: string }) {
  return {
    name: limparTexto(f.name),
    email: limparTexto(f.email).toLowerCase().replace(/\s/g, ""),
    organization: limparTexto(f.organization),
    services: limparTexto(f.services),
    message: limparTexto(f.message, true),
  };
}

// Anti-spam gratuito: campo invisível (honeypot) + tempo mínimo de preenchimento.
// Robôs preenchem todos os campos e enviam em menos de 1 segundo; pessoas não.
const TEMPO_MINIMO_MS = 3000;

const ContactPage = () => {
  const abertoEm = useRef(Date.now());
  const armadilha = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState({
    name: "",
    email: "",
    organization: "",
    services: "",
    message: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // 1. Trata e valida os campos (o que vai para o e-mail é sempre a versão tratada)
    const result = contactSchema.safeParse(tratarFormulario(form));
    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      result.error.errors.forEach((err) => {
        if (err.path[0]) fieldErrors[err.path[0] as string] = err.message;
      });
      setErrors(fieldErrors);
      return;
    }

    setErrors({});
    const dados = result.data;

    // Robô detectado: finge sucesso e não envia nada (assim ele não tenta de outro jeito)
    if (armadilha.current?.checked || Date.now() - abertoEm.current < TEMPO_MINIMO_MS) {
      toast.success("Mensagem enviada com sucesso! Entrarei em contato em breve.");
      return;
    }

    setIsSubmitting(true);

    try {
      // 2. Envia os dados para o Web3Forms (que manda pro seu e-mail)
      const response = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          access_key: "587cf765-8058-4861-9712-490a9722b910", // chave pública do Web3Forms (feita para ficar no front-end)
          name: dados.name,
          email: dados.email,
          organization: dados.organization || "Não informado",
          services: dados.services || "Não informado",
          message: dados.message,
          subject: `Novo contato do Portfólio - ${dados.name}`,
          botcheck: false, // o Web3Forms também descarta envios com botcheck marcado
        }),
      });

      const data = await response.json();

      if (data.success) {
        // Avisa o EspIAn que o envio foi confirmado (a tentativa sozinha não conta como envio)
        window.dispatchEvent(new CustomEvent("espian:formulario-enviado", { detail: "de contato" }));
        toast.success("Mensagem enviada com sucesso! Entrarei em contato em breve.");
        setForm({ name: "", email: "", organization: "", services: "", message: "" });
      } else {
        toast.error("Ocorreu um erro ao enviar. Tente novamente.");
      }
    } catch (error) {
      toast.error("Erro de conexão. Verifique sua internet e tente novamente.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const fields = [
    { label: "Qual é o seu nome?", key: "name", placeholder: "João Silva" },
    { label: "Qual é o seu e-mail?", key: "email", placeholder: "joao@email.com" },
    { label: "Qual é a sua empresa/organização?", key: "organization", placeholder: "Empresa & Cia" },
    { label: "Sobre o que quer conversar?", key: "services", placeholder: "Automação, agentes de IA, dashboards, uma vaga..." },
  ];

  return (
    <main className="section-dark min-h-[100svh]">
      <div className="container-wide pt-28 sm:pt-32 pb-16 sm:pb-20">
        <div className="grid lg:grid-cols-[1fr_320px] gap-12 lg:gap-16">
          {/* Form */}
          <div>
            <motion.h1
              initial={{ opacity: 0, y: 40, filter: "blur(10px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
              className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-semibold leading-[1.1] text-dark-fg mb-10 sm:mb-16"
            >
              Me conta o que está travando
            </motion.h1>

            <form onSubmit={handleSubmit} className="space-y-8 sm:space-y-12">
              {/* Honeypot: invisível para pessoas e leitores de tela; robôs marcam */}
              <input
                ref={armadilha}
                type="checkbox"
                name="botcheck"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                className="hidden"
              />
              {fields.map((field, i) => (
                <motion.div
                  key={field.key}
                  initial={{ opacity: 0, y: 20, filter: "blur(8px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  transition={{ delay: 0.1 + i * 0.08, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                >
                  <label className="flex items-baseline gap-3 mb-3">
                    <span className="text-sm font-medium text-dark-fg/80">{field.label}</span>
                  </label>
                  <input
                    type={field.key === "email" ? "email" : "text"}
                    value={form[field.key as keyof typeof form]}
                    onChange={(e) => setForm({ ...form, [field.key]: e.target.value })}
                    placeholder={field.placeholder}
                    disabled={isSubmitting}
                    className="w-full bg-transparent border-b border-dark-fg/20 pb-3 text-dark-fg placeholder:text-dark-fg/30 focus:outline-none focus:border-primary transition-colors text-base disabled:opacity-50"
                  />
                  {errors[field.key] && (
                    <p className="text-xs text-destructive mt-1">{errors[field.key]}</p>
                  )}
                </motion.div>
              ))}

              {/* Message */}
              <motion.div
                initial={{ opacity: 0, y: 20, filter: "blur(8px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                transition={{ delay: 0.42, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              >
                <label className="flex items-baseline gap-3 mb-3">
                  <span className="text-sm font-medium text-dark-fg/80">Sua mensagem</span>
                </label>
                <textarea
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  placeholder="Olá Weliton, gostaria de..."
                  rows={4}
                  disabled={isSubmitting}
                  className="w-full bg-transparent border-b border-dark-fg/20 pb-3 text-dark-fg placeholder:text-dark-fg/30 focus:outline-none focus:border-primary transition-colors resize-none text-base disabled:opacity-50"
                />
                {errors.message && (
                  <p className="text-xs text-destructive mt-1">{errors.message}</p>
                )}
              </motion.div>

              <motion.button
                initial={{ opacity: 0, filter: "blur(8px)" }}
                animate={{ opacity: 1, filter: "blur(0px)" }}
                transition={{ delay: 0.5, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                type="submit"
                disabled={isSubmitting}
                className="btn-primary-circle w-32 h-32 sm:w-40 sm:h-40 text-xs sm:text-sm font-semibold gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Enviando...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    Enviar!
                  </>
                )}
              </motion.button>
            </form>
          </div>

          {/* Sidebar */}
          <motion.aside
            initial={{ opacity: 0, filter: "blur(8px)" }}
            animate={{ opacity: 1, filter: "blur(0px)" }}
            transition={{ delay: 0.5, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-8 sm:space-y-10 pt-4 border-t border-dark-fg/10 lg:border-t-0 mt-4 lg:mt-0"
          >
            <div>
              <p className="text-xs uppercase tracking-widest text-dark-fg/40 mb-4">Detalhes de Contato</p>
              
              {/* E-mail */}
              <div className="flex flex-col gap-1 mb-4">
                <span className="text-xs text-dark-fg/50 font-medium">E-mail:</span>
                <a href="mailto:devweliton7@gmail.com" className="group flex items-center gap-2 text-sm text-dark-fg/80 hover:text-dark-fg transition-colors w-fit">
                  <Mail className="w-3.5 h-3.5 opacity-50 group-hover:opacity-100 transition-opacity" />
                  <span className="link-underline">devweliton7@gmail.com</span>
                </a>
              </div>
              
              {/* WhatsApp com Texto e Ícone Minimalista */}
              <div className="flex flex-col gap-1">
                <span className="text-xs text-dark-fg/50 font-medium">WhatsApp:</span>
                <a 
                  href="https://wa.me/5575983422981" 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  title="Chamar no WhatsApp: +55 (75) 9 8342-2981"
                  className="group inline-flex items-center justify-center w-10 h-10 rounded-xl bg-dark-fg/5 border border-dark-fg/10 text-dark-fg/70 hover:bg-primary/10 hover:border-primary/30 hover:text-primary transition-all duration-300 mt-1"
                >
                  <MessageCircle className="w-5 h-5" strokeWidth={1.5} />
                </a>
              </div>
            </div>
            
            <div>
              <p className="text-xs uppercase tracking-widest text-dark-fg/40 mb-3">Detalhes Comerciais</p>
              <p className="text-sm text-dark-fg/80 mb-2">Brasil</p>
              
              {/* Instagram */}
              <a href="https://www.instagram.com/welitondev" target="_blank" rel="noopener noreferrer" className="group flex items-center gap-2 text-sm text-dark-fg/80 hover:text-dark-fg transition-colors w-fit">
                <Instagram className="w-3.5 h-3.5 opacity-50 group-hover:opacity-100 transition-opacity" />
                <span className="link-underline">@welitondev</span>
              </a>
            </div>

            <div>
              <p className="text-xs uppercase tracking-widest text-dark-fg/40 mb-3">Redes Sociais</p>
              <div className="flex flex-col gap-2">
                <a href="https://github.com/jwelitonlima" target="_blank" rel="noopener noreferrer" className="text-sm text-dark-fg/80 hover:text-dark-fg transition-colors w-fit">
                  <span className="link-underline">GitHub</span>
                </a>
                <a href="https://www.linkedin.com/in/jweliton" target="_blank" rel="noopener noreferrer" className="text-sm text-dark-fg/80 hover:text-dark-fg transition-colors w-fit">
                  <span className="link-underline">LinkedIn</span>
                </a>
              </div>
            </div>
          </motion.aside>
        </div>
      </div>
    </main>
  );
};

export default ContactPage;
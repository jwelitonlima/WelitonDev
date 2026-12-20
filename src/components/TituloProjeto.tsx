import { partesDoTitulo } from "@/lib/titulo-projeto";

/** Título de card: nome do projeto em destaque e o complemento mais leve, na mesma linha de leitura. */
export const TituloProjeto = ({ titulo }: { titulo: string }) => {
  const [nome, complemento] = partesDoTitulo(titulo);
  if (!complemento) return <>{nome}</>;
  return (
    <>
      {nome}
      <span className="font-normal text-muted-foreground">
        <span aria-hidden> · </span>
        <span className="sr-only">: </span>
        {complemento}
      </span>
    </>
  );
};

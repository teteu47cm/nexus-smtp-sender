import re
import os

def fix_list(file_path):
    if not os.path.exists(file_path):
        return 0
        
    with open(file_path, 'r', encoding='utf-8', errors='ignore') as f:
        content = f.read()

    # Regex para capturar email:password
    email_regex = r'[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}'
    
    matches = list(re.finditer(email_regex, content))
    
    lines = []
    for i in range(len(matches)):
        email = matches[i].group()
        
        # Onde termina este email e começa a senha
        end_of_email = matches[i].end()
        
        # Procurar o próximo email para saber onde a senha termina
        next_start = matches[i+1].start() if i + 1 < len(matches) else len(content)
        
        # O bloco entre este email e o próximo
        block = content[end_of_email:next_start]
        
        # A senha geralmente vem após um ':' ou ' ' ou '|'
        pass_match = re.search(r'[:|; ]\s*(.*)', block)
        if pass_match:
            password = pass_match.group(1).strip()
            if password:
                lines.append(f"{email}:{password}")
        else:
            password = block.strip()
            if password:
                lines.append(f"{email}:{password}")

    # Remove duplicates
    unique_lines = list(dict.fromkeys(lines))

    with open(file_path, 'w', encoding='utf-8') as f:
        for line in unique_lines:
            f.write(line + '\n')
    
    return len(unique_lines)

try:
    count = fix_list('lista.txt')
    print(f"Organizado {count} itens.")
except Exception as e:
    print(f"Erro: {str(e)}")

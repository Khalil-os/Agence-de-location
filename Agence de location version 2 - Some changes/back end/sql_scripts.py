"""Lecteur des scripts du projet, y compris DELIMITER des triggers."""
def statements(source):
    delimiter, statement = ";", ""
    for line in source.splitlines():
        if not line.strip() or line.lstrip().startswith("--"):
            continue
        if line.startswith("DELIMITER "):
            if statement.strip():
                raise ValueError("Changement de délimiteur dans une instruction")
            delimiter = line.split()[1]
            continue
        statement += line.rstrip() + "\n"
        if statement.strip().endswith(delimiter):
            yield statement.strip()[:-len(delimiter)]
            statement = ""
    if statement.strip():
        raise ValueError("Instruction SQL incomplète")

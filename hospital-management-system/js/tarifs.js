document.addEventListener('DOMContentLoaded', function() {
    const tarifForm = document.getElementById('tarifForm');
    const tarifList = document.getElementById('tarifList');

    // Charger les tarifs
    function loadTarifs() {
        fetch('api/tarifs.php')
            .then(response => response.json())
            .then(tarifs => {
                tarifList.innerHTML = '';
                tarifs.forEach(tarif => {
                    const row = document.createElement('tr');
                    row.innerHTML = `
                        <td>${tarif.libelle}</td>
                        <td>${tarif.type}</td>
                        <td>${tarif.prix_unitaire} €</td>
                        <td>${tarif.description}</td>
                        <td>
                            <button onclick="editTarif(${tarif.id_tarif})">Modifier</button>
                            <button onclick="deleteTarif(${tarif.id_tarif})">Supprimer</button>
                        </td>
                    `;
                    tarifList.appendChild(row);
                });
            });
    }

    // Ajouter un tarif
    tarifForm.addEventListener('submit', function(e) {
        e.preventDefault();
        const formData = new FormData(tarifForm);
        const data = {};
        formData.forEach((value, key) => data[key] = value);

        fetch('api/tarifs.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(data),
        })
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                loadTarifs();
                tarifForm.reset();
            }
        });
    });

    // Fonctions pour modifier et supprimer
    window.editTarif = function(id) {
        // Logique pour modifier un tarif
    };

    window.deleteTarif = function(id) {
        if (confirm('Voulez-vous vraiment supprimer ce tarif ?')) {
            fetch('api/tarifs.php', {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ id: id }),
            })
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    loadTarifs();
                }
            });
        }
    };

    loadTarifs();
});

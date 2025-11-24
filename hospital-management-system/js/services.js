document.addEventListener('DOMContentLoaded', function() {
    const serviceForm = document.getElementById('serviceForm');
    const serviceList = document.getElementById('serviceList');

    // Charger les services
    function loadServices() {
        fetch('api/services.php')
            .then(response => response.json())
            .then(services => {
                serviceList.innerHTML = '';
                services.forEach(service => {
                    const row = document.createElement('tr');
                    row.innerHTML = `
                        <td>${service.libelle}</td>
                        <td>${service.description}</td>
                        <td>${service.responsable}</td>
                        <td>${service.telephone}</td>
                        <td>${service.email}</td>
                        <td>
                            <button onclick="editService(${service.id_service})">Modifier</button>
                            <button onclick="deleteService(${service.id_service})">Supprimer</button>
                        </td>
                    `;
                    serviceList.appendChild(row);
                });
            });
    }

    // Ajouter un service
    serviceForm.addEventListener('submit', function(e) {
        e.preventDefault();
        const formData = new FormData(serviceForm);
        const data = {};
        formData.forEach((value, key) => data[key] = value);

        fetch('api/services.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(data),
        })
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                loadServices();
                serviceForm.reset();
            }
        });
    });

    // Fonctions pour modifier et supprimer
    window.editService = function(id) {
        // Logique pour modifier un service
    };

    window.deleteService = function(id) {
        if (confirm('Voulez-vous vraiment supprimer ce service ?')) {
            fetch('api/services.php', {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ id: id }),
            })
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    loadServices();
                }
            });
        }
    };

    loadServices();
});

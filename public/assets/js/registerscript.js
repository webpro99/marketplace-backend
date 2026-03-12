 
            $(document).ready(function() {
                // Role selection functionality
                $('.role-option').click(function() {
                    // Remove active class from all options
                    $('.role-option').removeClass('active');
                    
                    // Add active class to clicked option
                    $(this).addClass('active');
                    
                    // Check the corresponding radio button
                    $(this).find('.role-input').prop('checked', true);
                    
                    // Hide all additional fields
                    $('.additional-fields').hide();
                    
                    // Show fields specific to selected role
                    var role = $(this).data('role');
                    $('#' + role + '-fields').show();
                });
                
                // Form submission validation
                $('form').submit(function(e) {
                    var roleSelected = $('input[name="role"]:checked').val();
                    
                    if (!roleSelected) {
                        e.preventDefault();
                        alert('Please select whether you want to register as a supplier or importer.');
                        return false;
                    }
                });
            });
    
    document.getElementById("registerForm").addEventListener("submit", async function(e){

e.preventDefault();

const form = e.target;

const password = form.password.value;
const confirmPassword = form.confirmPassword.value;

if(password !== confirmPassword){
alert("Passwords do not match");
return;
}

const role = document.querySelector('input[name="role"]:checked')?.value;

if(!role){
alert("Please select role");
return;
}

const data = {

name: form.name.value,
email: form.email.value,
phone: form.phone.value,
username: form.username.value,
password: password,
role: role,

businessName: form.businessName?.value || null,
businessRegistrationNumber: form.businessRegistrationNumber?.value || null,
productCategory: form.productCategory?.value || null,

companyName: form.companyName?.value || null,
importLicenseNumber: form.importLicenseNumber?.value || null,
countriesOfInterest: form.countriesOfInterest?.value || null

};

try{

const res = await fetch("/api/auth/register",{

method:"POST",
headers:{
"Content-Type":"application/json"
},
body:JSON.stringify(data)

});

const result = await res.json();

alert(result.message);

if(res.ok){
window.location.href="login.html";
}

}catch(err){

console.log(err);
alert("Server error");

}

});
         
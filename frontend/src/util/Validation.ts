export const validateFirstName = (name:string):string|null =>{
    if(!name || name.trim().length === 0){
        return "First name is required!";
    }
    return null;
}

export const validateLastName = (name:string):string|null =>{
    if(!name || name.trim().length === 0){
        return "Last name is required!";
    }
    return null;
}

export const validateCountryCode = (countryCode:string):string|null =>{
    const regex = /^\+[1-9]\d{0,3}$/;
    if(!countryCode){
        return "Country code is required!";
    }

    if(!regex.test(countryCode)){
        return "Invalid country code!";
    }

    return null;
}

export const validatePhoneNo = (phoneNo:string):string|null=>{
    const regex = /^[1-9][0-9]{6,14}$/;

    if(!phoneNo){
        return "Contact number is required!";
    }
    if(!regex.test(phoneNo)){
        return "Enter a valid contact number!";
    }       
    return null;
}

export const validateProfileImage = (image:{
    uri:string;
    type?:string;
    fileSize?:number;
}|null
):string|null =>{
    if(!image){
        return "Profile image is required!";
    }
    if(image.type && !["image/jpeg","image/jpg","image/png"].includes(image.type)){
        return "Only JPG, JPEG and PNG images are allowed!";
    }
    if(image.fileSize && image.fileSize > 10 * 1024 * 1024){
        return "Image size should be less than 10MB!";
    }
    return null;
}

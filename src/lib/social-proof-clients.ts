export interface SocialProofClient {
  name: string;
  city: string;
  gender: 'M' | 'F';
  serviceEn: string;
  serviceHi: string;
  minsAgo: number;
}

const FEMALE_FIRST = [
  'Aarohi', 'Aditi', 'Aishwarya', 'Akanksha', 'Akshita', 'Alka', 'Amrita', 'Ananya', 'Anjali', 'Ankita',
  'Anushka', 'Aparna', 'Archana', 'Arpita', 'Arundhati', 'Ashwini', 'Avani', 'Ayesha', 'Bhavana', 'Bhavya',
  'Bhumika', 'Chaitali', 'Charu', 'Chitra', 'Damini', 'Deepa', 'Deepika', 'Deepti', 'Devika', 'Diksha',
  'Divya', 'Drishti', 'Ekta', 'Esha', 'Gargi', 'Garima', 'Gauri', 'Gayatri', 'Geeta', 'Geetanjali',
  'Harshita', 'Hema', 'Himani', 'Ira', 'Ishita', 'Jahnvi', 'Jaya', 'Jayashree', 'Juhi', 'Jyoti',
  'Kajal', 'Kalpana', 'Kamini', 'Kanika', 'Karishma', 'Kavita', 'Kavya', 'Keerthi', 'Khushi', 'Kiran',
  'Kirti', 'Komal', 'Kriti', 'Kritika', 'Kuhu', 'Kumud', 'Lakshmi', 'Lata', 'Lavanya', 'Leena',
  'Madhu', 'Madhuri', 'Mahima', 'Maitri', 'Malvika', 'Mamta', 'Manisha', 'Mansi', 'Meenakshi', 'Meera',
  'Megha', 'Mehak', 'Minal', 'Mitali', 'Monika', 'Mrinalini', 'Muskan', 'Naina', 'Nandini', 'Neha',
  'Nidhi', 'Niharika', 'Nikita', 'Nilam', 'Nirmala', 'Nisha', 'Nishi', 'Nivedita', 'Nupur', 'Pallavi',
  'Pankhuri', 'Parul', 'Payal', 'Pooja', 'Poonam', 'Prachi', 'Pragati', 'Pragya', 'Pranjal', 'Pratibha',
  'Prerna', 'Preeti', 'Priya', 'Priyanka', 'Purnima', 'Pushpa', 'Rachna', 'Radha', 'Radhika', 'Ragini',
  'Rajni', 'Rakhi', 'Rashi', 'Rashmi', 'Reema', 'Reena', 'Rekha', 'Renu', 'Renuka', 'Richa',
  'Riddhi', 'Ritu', 'Ritika', 'Riya', 'Rohini', 'Roshni', 'Ruchi', 'Ruchika', 'Rukmini', 'Rupali',
  'Sadhana', 'Sakshi', 'Saloni', 'Samiksha', 'Sanchita', 'Sandhya', 'Sangeeta', 'Sanjana', 'Sanskriti', 'Sapna',
  'Sarita', 'Saroj', 'Saumya', 'Savita', 'Seema', 'Shalini', 'Sharmila', 'Shefali', 'Shikha', 'Shilpa',
  'Shivani', 'Shivangi', 'Shobha', 'Shraddha', 'Shreya', 'Shrishti', 'Shruti', 'Shubhangi', 'Shweta', 'Siddhi',
  'Simran', 'Smriti', 'Sneha', 'Sonal', 'Sonali', 'Sonia', 'Sonam', 'Soumya', 'Srishti', 'Stuti',
  'Subhadra', 'Sucheta', 'Sudha', 'Suhani', 'Sujata', 'Sukanya', 'Suman', 'Sumedha', 'Sunaina', 'Sunita',
  'Supriya', 'Surabhi', 'Surbhi', 'Sushma', 'Suvarna', 'Swati', 'Tanvi', 'Tanya', 'Tara', 'Taruna',
  'Tejaswini', 'Tripti', 'Trisha', 'Tulsi', 'Ujjwala', 'Uma', 'Unnati', 'Upasana', 'Urmila', 'Usha',
  'Vaidehi', 'Vaishali', 'Vaishnavi', 'Vandana', 'Vani', 'Varsha', 'Vasudha', 'Vedika', 'Veena', 'Vibha',
  'Vidhi', 'Vidya', 'Vijaya', 'Vinita', 'Vishakha', 'Vrinda', 'Yamini', 'Yashasvi', 'Yashoda', 'Yogita',
  'Zoya', 'Aanchal', 'Aarti', 'Abhilasha', 'Aishani', 'Alisha', 'Amisha', 'Anamika', 'Anindita', 'Anupama',
];

const MALE_FIRST = [
  'Aakash', 'Aarav', 'Abhay', 'Abhinav', 'Abhishek', 'Aditya', 'Ajay', 'Ajit', 'Akash', 'Akhil',
  'Akshay', 'Alok', 'Aman', 'Amar', 'Amarendra', 'Amit', 'Amitabh', 'Amol', 'Amrit', 'Anand',
  'Anant', 'Aniket', 'Anil', 'Anirudh', 'Ankit', 'Ankur', 'Anshul', 'Anuj', 'Anup', 'Anurag',
  'Aravind', 'Arjun', 'Arpit', 'Arun', 'Arvind', 'Aryan', 'Ashish', 'Ashok', 'Ashutosh', 'Ashwin',
  'Atharva', 'Atul', 'Avinash', 'Ayush', 'Balaji', 'Bharat', 'Bhaskar', 'Bhavesh', 'Brijesh', 'Chandan',
  'Chetan', 'Chirag', 'Darshan', 'Deepak', 'Dev', 'Devansh', 'Devendra', 'Devesh', 'Dhananjay', 'Dheeraj',
  'Dinesh', 'Dipesh', 'Divyansh', 'Dushyant', 'Gagan', 'Gaurav', 'Gautam', 'Girish', 'Gopal', 'Govind',
  'Gulshan', 'Harish', 'Harsh', 'Harshad', 'Harshvardhan', 'Hemant', 'Himanshu', 'Hitesh', 'Hrithik', 'Ishan',
  'Jagdish', 'Jai', 'Jaideep', 'Jatin', 'Jayant', 'Jayesh', 'Jitendra', 'Kabir', 'Kailash', 'Kamal',
  'Kapil', 'Karan', 'Kartik', 'Kartikeya', 'Kaushal', 'Keshav', 'Kiran', 'Kishan', 'Kishore', 'Krishna',
  'Kshitij', 'Kuldeep', 'Kumar', 'Kunal', 'Lakshman', 'Lakshya', 'Lalit', 'Lokesh', 'Madan', 'Madhav',
  'Mahendra', 'Mahesh', 'Manan', 'Manav', 'Mandeep', 'Manish', 'Manoj', 'Mayank', 'Mayur', 'Mihir',
  'Milind', 'Mohan', 'Mohit', 'Mukesh', 'Nakul', 'Naman', 'Nandkishore', 'Narayan', 'Narendra', 'Naresh',
  'Naveen', 'Neeraj', 'Nikhil', 'Nilesh', 'Niraj', 'Nirmal', 'Nishant', 'Nitin', 'Omkar', 'Pankaj',
  'Parag', 'Paresh', 'Parth', 'Pavan', 'Piyush', 'Prabhat', 'Pradeep', 'Praful', 'Prakash', 'Pranav',
  'Prashant', 'Prateek', 'Praveen', 'Prem', 'Prince', 'Pritam', 'Priyanshu', 'Puneet', 'Purushottam', 'Pushkar',
  'Raghav', 'Raghavendra', 'Rahul', 'Raj', 'Rajat', 'Rajeev', 'Rajendra', 'Rajesh', 'Rajiv', 'Rakesh',
  'Ram', 'Ramesh', 'Ranbir', 'Randeep', 'Ranjit', 'Ravi', 'Ravindra', 'Rishabh', 'Rishi', 'Ritesh',
  'Rohan', 'Rohit', 'Ronak', 'Roshan', 'Rudra', 'Rupesh', 'Sachin', 'Sagar', 'Sahil', 'Sajal',
  'Sameer', 'Sandeep', 'Sanjay', 'Sanjeev', 'Sanket', 'Santosh', 'Sarthak', 'Satish', 'Satyam', 'Saurabh',
  'Shailesh', 'Shakti', 'Shankar', 'Shantanu', 'Sharad', 'Shashank', 'Shekhar', 'Shikhar', 'Shishir', 'Shivam',
  'Shreyas', 'Shubham', 'Siddharth', 'Sohan', 'Somesh', 'Srikant', 'Subhash', 'Sudhanshu', 'Sudhir', 'Suhas',
  'Sujit', 'Sukhdev', 'Sumit', 'Sunil', 'Sunny', 'Suraj', 'Surendra', 'Suresh', 'Surya', 'Sushant',
  'Sushil', 'Swapnil', 'Tanmay', 'Tarun', 'Tejas', 'Tushar', 'Uday', 'Ujjwal', 'Umang', 'Umesh',
  'Utkarsh', 'Vaibhav', 'Varun', 'Vasant', 'Vedant', 'Venkatesh', 'Vicky', 'Vidit', 'Vijay', 'Vikas',
];

const LAST_NAMES = [
  'Sharma', 'Verma', 'Gupta', 'Agarwal', 'Jain', 'Patel', 'Singh', 'Kumar', 'Mehta', 'Shah',
  'Desai', 'Joshi', 'Kulkarni', 'Deshmukh', 'Nair', 'Menon', 'Iyer', 'Iyengar', 'Reddy', 'Rao',
  'Choudhary', 'Chauhan', 'Rajput', 'Thakur', 'Tiwari', 'Mishra', 'Pandey', 'Dubey', 'Shukla', 'Tripathi',
  'Saxena', 'Srivastava', 'Mathur', 'Bhatnagar', 'Kapoor', 'Malhotra', 'Khanna', 'Bhatia', 'Sethi', 'Arora',
  'Chopra', 'Bansal', 'Garg', 'Mittal', 'Goel', 'Singhal', 'Aggarwal', 'Khandelwal', 'Maheshwari', 'Rathore',
  'Solanki', 'Parmar', 'Yadav', 'Chawla', 'Bhardwaj', 'Vashisht', 'Kaushik', 'Upadhyay', 'Pathak', 'Trivedi',
  'Bhatt', 'Purohit', 'Dave', 'Modi', 'Gandhi', 'Parekh', 'Kothari', 'Soni', 'Sheth', 'Pawar',
  'Shinde', 'Jadhav', 'Patil', 'Kadam', 'Gokhale', 'Apte', 'Bhosale', 'Chatterjee', 'Banerjee', 'Mukherjee',
  'Roy', 'Sen', 'Das', 'Bose', 'Ghosh', 'Dutta', 'Sengupta', 'Bhattacharya', 'Pillai', 'Krishnan',
  'Subramanian', 'Sundaram', 'Venkataraman', 'Natarajan', 'Varma', 'Naidu', 'Chakraborty', 'Kaur', 'Gill', 'Sandhu',
];

const CITIES = [
  'Mumbai', 'New Delhi', 'Bengaluru', 'Pune', 'Jaipur', 'Ahmedabad', 'Hyderabad', 'Chennai', 'Kolkata', 'Surat',
  'Lucknow', 'Indore', 'Chandigarh', 'Bhopal', 'Nagpur', 'Noida', 'Gurugram', 'Kochi', 'Vadodara', 'Nashik',
  'Patna', 'Ranchi', 'Bhubaneswar', 'Guwahati', 'Dehradun', 'Udaipur', 'Jodhpur', 'Varanasi', 'Agra', 'Kanpur',
  'Rajkot', 'Thane', 'Navi Mumbai', 'Visakhapatnam', 'Coimbatore', 'Mysuru', 'Amritsar', 'Ludhiana', 'Jalandhar', 'Raipur',
  'Gwalior', 'Jabalpur', 'Kota', 'Ajmer', 'Bikaner', 'Faridabad', 'Ghaziabad', 'Meerut', 'Prayagraj', 'Gorakhpur',
  'Thiruvananthapuram', 'Madurai', 'Vijayawada', 'Tirupati', 'Mangaluru', 'Hubballi', 'Siliguri', 'Durgapur', 'Jamshedpur', 'Shimla',
  'Dubai', 'Singapore', 'London', 'Toronto', 'New York', 'Sydney', 'Melbourne', 'Abu Dhabi', 'Doha', 'Kuala Lumpur',
];

const SERVICES: { en: string; hi: string }[] = [
  { en: 'Complete Life Report', hi: 'संपूर्ण जीवन रिपोर्ट' },
  { en: 'Name Correction', hi: 'नाम सुधार' },
  { en: 'Baby Name Numerology', hi: 'शिशु नाम अंक ज्योतिष' },
  { en: 'Lo Shu Grid Analysis', hi: 'लो शू ग्रिड विश्लेषण' },
  { en: 'Mobile Number Numerology', hi: 'मोबाइल नंबर अंक ज्योतिष' },
  { en: 'Business Name Numerology', hi: 'व्यवसाय नाम अंक ज्योतिष' },
  { en: 'Couple Compatibility Report', hi: 'युगल अनुकूलता रिपोर्ट' },
  { en: 'Personal Year Consultancy', hi: 'व्यक्तिगत वर्ष परामर्श' },
  { en: 'Signature Analysis', hi: 'हस्ताक्षर विश्लेषण' },
  { en: 'Destiny Matrix Analysis', hi: 'डेस्टिनी मैट्रिक्स विश्लेषण' },
  { en: 'Pythagorean Birth Chart', hi: 'पाइथागोरस जन्म चार्ट' },
  { en: 'Complete Business Report', hi: 'संपूर्ण व्यवसाय रिपोर्ट' },
];

/**
 * Generates 500 deterministic, realistic Male & Female client records (250 Female + 250 Male)
 * with Indian & international cities and purchased numerology services.
 */
function buildClients(): SocialProofClient[] {
  const list: SocialProofClient[] = [];
  for (let i = 0; i < 250; i++) {
    const fName = FEMALE_FIRST[i % FEMALE_FIRST.length];
    const fLast = LAST_NAMES[(i * 7 + 3) % LAST_NAMES.length];
    const fCity = CITIES[(i * 11 + 5) % CITIES.length];
    const fSvc = SERVICES[(i * 3) % SERVICES.length];
    list.push({
      name: `${fName} ${fLast}`,
      city: fCity,
      gender: 'F',
      serviceEn: fSvc.en,
      serviceHi: fSvc.hi,
      minsAgo: ((i * 5 + 2) % 45) + 1,
    });

    const mName = MALE_FIRST[i % MALE_FIRST.length];
    const mLast = LAST_NAMES[(i * 13 + 11) % LAST_NAMES.length];
    const mCity = CITIES[(i * 17 + 9) % CITIES.length];
    const mSvc = SERVICES[(i * 5 + 1) % SERVICES.length];
    list.push({
      name: `${mName} ${mLast}`,
      city: mCity,
      gender: 'M',
      serviceEn: mSvc.en,
      serviceHi: mSvc.hi,
      minsAgo: ((i * 7 + 4) % 45) + 1,
    });
  }
  return list;
}

export const SOCIAL_PROOF_CLIENTS: SocialProofClient[] = buildClients();

const {createApp} = Vue

const afterSchool = createApp({


    data(){
        return{
            sitename: "After School Classes",

            // address of our Express server (change it to the Render link later)
            apiUrl: "https://m01044942-after-school.onrender.com",

            // all the lessons, filled by fetchLessons()
            lessons: [],

            // which attribute to sort by, and in which order
            sortBy: "topic",
            sortOrder: "ascending",

            // the lessons the user added to the cart
            cart: [],

            // true = lesson page, false = cart page
            showLessons: true,

            // what the user types in the checkout form
            order: {
                name: "",
                phone: ""
            },

            // the confirmation message shown after an order is submitted
            message: "",

            // what the user types in the search box
            searchText: "",

            // the ids of the lessons found by the server (null = no search, show every lesson)
            searchIds: null,

            // all the teachers, filled by fetchTeachers()
            teachers: [],

            // the teacher chosen in the menu ("" = all teachers)
            selectedTeacher: "",

            // the ids of the lessons taught by the chosen teacher (null = show every lesson)
            teacherIds: null
        }
    },

    // computed: values that Vue recalculates automatically when something changes
    computed:{
        // the lessons in the order chosen by the user
        sortedLessons: function(){
            var attribute = this.sortBy;
            var order = this.sortOrder;

            // compare two lessons: returns 1, -1 or 0
            function compare(a, b){
                var first = a[attribute];
                var second = b[attribute];

                // text is compared in lower case so "art" and "Art" are equal
                if (typeof first === "string") {
                    first = first.toLowerCase();
                    second = second.toLowerCase();
                }

                var result = 0;
                if (first > second) result = 1;
                if (first < second) result = -1;

                // descending order = flip the result
                if (order === "descending") result = result * -1;

                return result;
            }

            // keep only the lessons the search found and the chosen teacher teaches
            // (null means "no filter", so every lesson passes)
            var list = [];
            for (var i = 0; i < this.lessons.length; i++) {
                var lesson = this.lessons[i];
                var passSearch = this.searchIds === null || this.searchIds.includes(lesson._id);
                var passTeacher = this.teacherIds === null || this.teacherIds.includes(lesson._id);

                if (passSearch && passTeacher) {
                    list.push(lesson);
                }
            }

            return list.sort(compare);
        },

        // the name must be letters only (spaces are allowed between the words)
        nameValid: function(){
            return /^[A-Za-z ]+$/.test(this.order.name.trim());
        },

        // the phone must be numbers only
        phoneValid: function(){
            return /^[0-9]+$/.test(this.order.phone);
        },

        // the Checkout button works only when both are valid
        checkoutValid: function(){
            return this.nameValid && this.phoneValid;
        }
    },

    // created() runs once when the page opens
    created(){
        this.fetchLessons();
        this.fetchTeachers();
    },

    // methods: the functions the page can use
    methods:{
        // GET /lessons: ask the server for every lesson
        async fetchLessons(){
            const url = this.apiUrl + "/lessons";
            let response = await fetch(url);
            this.lessons = await response.json();
        },

        // GET /search?q=...: the server searches, we keep the ids of the lessons it found
        async searchLessons(){
            // an empty search box = show every lesson again
            if (this.searchText.trim() === "") {
                this.searchIds = null;
                return;
            }

            const url = this.apiUrl + "/search?q=" + encodeURIComponent(this.searchText.trim());
            let response = await fetch(url);
            var found = await response.json();

            var ids = [];
            for (var i = 0; i < found.length; i++) {
                ids.push(found[i]._id);
            }
            this.searchIds = ids;
        },

        // GET /teachers: ask the server for every teacher (for the menu)
        async fetchTeachers(){
            const url = this.apiUrl + "/teachers";
            let response = await fetch(url);
            this.teachers = await response.json();
        },

        // GET /teachers/:id/lessons: the server tells us which lessons this teacher teaches
        async chooseTeacher(){
            // "All teachers" = show every lesson again
            if (this.selectedTeacher === "") {
                this.teacherIds = null;
                return;
            }

            const url = this.apiUrl + "/teachers/" + this.selectedTeacher + "/lessons";
            let response = await fetch(url);
            var found = await response.json();

            var ids = [];
            for (var i = 0; i < found.length; i++) {
                ids.push(found[i]._id);
            }
            this.teacherIds = ids;
        },

        // Add to Cart: one space less, and the lesson goes into the cart
        addToCart(lesson){
            lesson.space = lesson.space - 1;
            this.cart.push(lesson);
            this.message = "";
        },

        // Remove: the space goes back to the lesson, and the row leaves the cart
        removeFromCart(index){
            var lesson = this.cart[index];
            lesson.space = lesson.space + 1;
            this.cart.splice(index, 1);

            // an empty cart has nothing to show, so go back to the lesson page
            if (this.cart.length === 0) {
                this.showLessons = true;
            }
        },

        // Checkout button: save the order (POST), then update the spaces (PUT)
        async submitOrder(){
            // 1. count how many spaces were chosen for each lesson in the cart
            var items = [];
            var lessonsInCart = [];

            for (var i = 0; i < this.cart.length; i++) {
                var lesson = this.cart[i];
                var found = false;

                for (var j = 0; j < items.length; j++) {
                    if (items[j].lessonId === lesson._id) {
                        items[j].spaces = items[j].spaces + 1;
                        found = true;
                    }
                }

                // the first time we see this lesson: add it to both lists
                if (found === false) {
                    items.push({ lessonId: lesson._id, spaces: 1 });
                    lessonsInCart.push(lesson);
                }
            }

            // 2. POST /orders: save the new order
            var orderBody = {
                name: this.order.name.trim(),
                phone: this.order.phone,
                items: items
            };

            var postResponse = await fetch(this.apiUrl + "/orders", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(orderBody)
            });

            if (!postResponse.ok) {
                this.message = "Sorry, the order could not be submitted.";
                return;
            }

            // 3. PUT /lessons/:id: save the new number of spaces of each lesson
            for (var k = 0; k < lessonsInCart.length; k++) {
                await fetch(this.apiUrl + "/lessons/" + lessonsInCart[k]._id, {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ space: lessonsInCart[k].space })
                });
            }

            // 4. show the confirmation, empty the cart and the form, go back to the lessons
            this.message = "Thank you " + orderBody.name + ", your order has been submitted.";
            this.cart = [];
            this.order.name = "";
            this.order.phone = "";
            this.showLessons = true;
        },

        // Cart button: switch between the lesson page and the cart page
        toggleCart(){
            this.showLessons = !this.showLessons;
        }
    }
})

// connect the Vue app to the div with id="app"
afterSchool.mount('#app')

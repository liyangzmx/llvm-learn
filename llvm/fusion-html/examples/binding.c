// The caller supplies two rows of three int values and i is 0 or 1.
// The increment and the sum must both be representable as int.
int score(int a[][3], int i) {
    int first = a[i][1];
    {
        int i = 0;
        a[i][1] += 1;
    }
    return first + a[i][1];
}
